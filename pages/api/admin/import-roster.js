import { randomBytes } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'
import { readBearerToken } from '../../../lib/server-auth'
import { rosterVerdict, validSchoolId } from '../../../lib/roster-access.mjs'
import {
  validateRosterRows, placeRow, familyContactFor, gradeNumber,
  makeClassCode, randomSuffix,
} from '../../../lib/roster-import'

function serverClient(key) {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}

function safeError(error, fallback) {
  const message = String(error?.message || '')
  if (/duplicate|already registered|already exists/i.test(message)) return 'An account with this username already exists.'
  return fallback
}

/** Resolve the caller, the school they named, and their membership of it. */
async function requireRosterAdmin(req, schoolId) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const publishable = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !publishable || !service) return { status: 500, error: 'Server authentication is not configured.' }
  const token = readBearerToken(req)
  if (!token) return { status: 401, error: 'Sign in to continue.' }
  const { data: { user }, error } = await serverClient(publishable).auth.getUser(token)
  if (error || !user?.id) return { status: 401, error: 'Invalid or expired session.' }

  const admin = serverClient(service)
  const { data: profile, error: profileError } = await admin.from('users')
    .select('id, email, name, role').eq('auth_user_id', user.id).order('id', { ascending: true }).limit(1).maybeSingle()
  if (profileError) return { status: 500, error: 'Could not verify the user profile.' }

  // No school named: answer with the schools this person may import for, so the upload screen can
  // offer a choice instead of guessing. A person with one school never sees the choice.
  if (!schoolId) {
    const { data: memberships, error: listError } = await admin.from('ap_memberships')
      .select('role, school:ap_schools(id, name)').eq('auth_user_id', user.id).limit(100)
    if (listError) return { status: 500, error: 'Could not load your schools.' }
    return { listOnly: true, user, profile, admin, schools: (memberships || []).map((row) => ({ id: row.school?.id, name: row.school?.name || 'School', role: row.role })).filter((row) => row.id) }
  }

  const { data: membership, error: membershipError } = await admin.from('ap_memberships')
    .select('role').eq('school_id', schoolId).eq('auth_user_id', user.id).maybeSingle()
  if (membershipError) return { status: 500, error: 'Could not verify school access.' }

  const verdict = rosterVerdict({ user, profile, membership })
  if (!verdict.ok) return verdict

  const { data: school, error: schoolError } = await admin.from('ap_schools')
    .select('id, name').eq('id', schoolId).maybeSingle()
  if (schoolError || !school?.id) return { status: 404, error: 'That school could not be found.' }

  return { user, profile, admin, schoolId, school, membershipRole: verdict.membershipRole }
}

async function findAuthUserByEmail(admin, email) {
  for (let page = 1; page <= 20; page += 1) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 })
    if (error) throw error
    const found = data?.users?.find((user) => user.email?.toLowerCase() === email)
    if (found) return found
    if ((data?.users?.length || 0) < 1000) break
  }
  return null
}

/**
 * Create a class for this school, with a code that does not collide with anyone's.
 *
 * class_code is globally unique by design -- /api/join-class looks a code up with no school filter,
 * because a child typing a join code has not told us their school yet. So a generated code carries
 * the school's own prefix and a random tail, and a collision is retried rather than weakening the
 * constraint that makes joining work.
 */
async function createClass(admin, { schoolId, schoolName, teacherId, name, grade, homeroom }) {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const code = makeClassCode(schoolName, grade, randomSuffix(randomBytes(4)))
    const { data, error } = await admin.from('classes').insert({
      school_id: schoolId,
      teacher_id: teacherId,
      class_name: name,
      grade_level: gradeNumber(grade),
      class_code: code,
      is_homeroom: !!homeroom,
    }).select('id, class_name, class_code, grade_level').single()
    if (!error) return data
    if (!/duplicate|unique/i.test(String(error.message || ''))) throw error
  }
  throw new Error(`Could not mint a unique class code for ${name}.`)
}

async function importRow(admin, row, { schoolId, classIds }) {
  const { data: profileRows, error: profileLookupError } = await admin.from('users')
    .select('id, name, email, role, auth_user_id, grade_level, state_student_id, school_id, parent_email, enrollment_status')
    .eq('email', row.email).limit(1)
  if (profileLookupError) throw profileLookupError
  let profile = profileRows?.[0] || null

  // A username is global (it becomes an email at students.askvic.ai), so two schools can ask for the
  // same one. Refuse rather than adopt: silently moving another school's child onto this roster is
  // the worst thing this endpoint could do, and it would look like a successful import.
  if (profile?.school_id && profile.school_id !== schoolId) {
    throw new Error('That VIC Username already belongs to a student at another school.')
  }

  let authUser = profile?.auth_user_id ? { id: profile.auth_user_id } : await findAuthUserByEmail(admin, row.email)
  let createdAuth = false
  let changed = false

  if (!authUser) {
    const { data, error } = await admin.auth.admin.createUser({
      email: row.email,
      password: row.password,
      email_confirm: true,
      user_metadata: { name: row.name, role: 'student' },
    })
    if (error || !data?.user?.id) throw new Error(safeError(error, 'Could not create the student authentication account.'))
    authUser = data.user
    createdAuth = true
    changed = true
  }

  const selection = 'id, name, email, role, auth_user_id, grade_level, state_student_id, school_id, parent_email, enrollment_status'
  try {
    if (!profile) {
      const { data, error } = await admin.from('users').insert({
        name: row.name,
        email: row.email,
        role: 'student',
        auth_user_id: authUser.id,
        school_id: schoolId,
        grade_level: gradeNumber(row.grade),
        state_student_id: row.studentId || null,
        parent_email: row.guardianEmail || null,
        ...(row.enrollmentStatus ? { enrollment_status: row.enrollmentStatus } : {}),
      }).select(selection).single()
      if (error) throw error
      profile = data
      changed = true
    } else {
      const patch = {}
      if (profile.name !== row.name) patch.name = row.name
      if (profile.role !== 'student') patch.role = 'student'
      if (profile.auth_user_id !== authUser.id) patch.auth_user_id = authUser.id
      if (!profile.school_id) patch.school_id = schoolId
      // Fill a blank, never overwrite a choice. A child moved up or down a level deliberately, a
      // student id corrected by the office, a guardian address a teacher fixed by hand -- none of
      // those may be reset by next term's roster upload, which is usually just adding new children.
      const fromCsv = gradeNumber(row.grade)
      if (profile.grade_level == null && Number.isInteger(fromCsv)) patch.grade_level = fromCsv
      if (!profile.state_student_id && row.studentId) patch.state_student_id = row.studentId
      if (!profile.parent_email && row.guardianEmail) patch.parent_email = row.guardianEmail
      // Enrollment status is the exception: when the school states it, the school is right. A blank
      // column still changes nothing, so a file that omits it cannot re-enroll a withdrawn child.
      if (row.enrollmentStatus && profile.enrollment_status !== row.enrollmentStatus) patch.enrollment_status = row.enrollmentStatus
      if (Object.keys(patch).length) {
        const { data, error } = await admin.from('users').update(patch).eq('id', profile.id).select(selection).single()
        if (error) throw error
        profile = data
        changed = true
      }
    }

    if (classIds.length) {
      const { data: enrollments, error: enrollmentError } = await admin.from('enrollments')
        .select('class_id').eq('student_id', profile.id).in('class_id', classIds)
      if (enrollmentError) throw enrollmentError
      const enrolled = new Set((enrollments || []).map((item) => String(item.class_id)))
      const missing = classIds.filter((id) => !enrolled.has(String(id)))
      if (missing.length) {
        const { error } = await admin.from('enrollments').insert(
          missing.map((classId) => ({ student_id: profile.id, class_id: classId, support_level: 'core' }))
        )
        if (error) throw error
        changed = true
      }
    }

    // The family columns have been validated and shown in preview since the importer was written,
    // and thrown away at this point every time. student_family_contacts has existed since Dec 1
    // with nothing writing to it. This is that write.
    const contact = familyContactFor(row, schoolId, profile.id)
    if (contact) {
      const { error } = await admin.from('student_family_contacts')
        .upsert(contact, { onConflict: 'student_id,phone' })
      if (error) throw error
      changed = true
    }
  } catch (error) {
    if (createdAuth) await admin.auth.admin.deleteUser(authUser.id)
    throw error
  }

  return createdAuth ? 'created' : changed ? 'updated' : 'alreadyExisting'
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store')
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Method not allowed.' })
  }

  const mode = req.body?.mode
  if (!['schools', 'preview', 'import'].includes(mode)) return res.status(400).json({ error: 'Invalid import mode.' })

  const schoolId = mode === 'schools' ? '' : req.body?.schoolId
  if (mode !== 'schools' && !validSchoolId(schoolId)) return res.status(400).json({ error: 'Choose a school.' })

  const auth = await requireRosterAdmin(req, schoolId)
  if (auth.error) return res.status(auth.status).json({ error: auth.error })
  if (mode === 'schools') return res.status(200).json({ schools: auth.schools })

  const validation = validateRosterRows(req.body?.rows)
  if (validation.error) return res.status(400).json({ error: validation.error })
  if (!validation.rows.length) return res.status(400).json({ error: 'The CSV does not contain any student rows.' })

  const { data: existingClasses, error: classError } = await auth.admin.from('classes')
    .select('id, class_name, class_code, grade_level').eq('school_id', auth.schoolId).limit(1000)
  if (classError) return res.status(500).json({ error: 'Could not load this school’s classes.' })
  const schoolClasses = existingClasses || []

  if (mode === 'preview') {
    const willCreate = new Map()
    const rows = validation.rows.map(({ password, legacyClassCodes, ...row }) => {
      if (!row.valid) return { ...row, placement: null }
      const placed = placeRow({ ...row, legacyClassCodes }, schoolClasses)
      if (placed.create) willCreate.set(placed.create.name.toLowerCase(), placed.create)
      return {
        ...row,
        placement: {
          classIds: placed.classIds,
          creating: placed.create?.name || '',
          notices: placed.notices,
        },
      }
    })
    return res.status(200).json({
      rows,
      newClasses: [...willCreate.values()].map((item) => item.name),
      summary: {
        total: validation.rows.length,
        valid: validation.rows.filter((row) => row.valid).length,
        skipped: validation.rows.filter((row) => !row.valid).length,
        withFamilyPhone: validation.rows.filter((row) => row.valid && row.familyPhone).length,
      },
    })
  }

  // Create every class the roster needs before importing anyone, so a half-finished run cannot
  // leave some children placed and others not for want of a class that was always going to exist.
  const classes = [...schoolClasses]
  const results = []
  const created = new Map()
  for (const row of validation.rows) {
    if (!row.valid) continue
    const placed = placeRow(row, classes)
    if (!placed.create || created.has(placed.create.name.toLowerCase())) continue
    try {
      const made = await createClass(auth.admin, {
        schoolId: auth.schoolId,
        schoolName: auth.school.name,
        teacherId: auth.profile.id,
        ...placed.create,
      })
      created.set(placed.create.name.toLowerCase(), made)
      classes.push(made)
    } catch (error) {
      return res.status(500).json({ error: safeError(error, `Could not create the class ${placed.create.name}.`) })
    }
  }

  for (const row of validation.rows) {
    const base = { rowNumber: row.rowNumber, username: row.username, email: row.email }
    if (!row.valid) {
      results.push({ ...base, status: 'skipped', error: row.errors.join(' ') })
      continue
    }
    const placed = placeRow(row, classes)
    try {
      const status = await importRow(auth.admin, row, { schoolId: auth.schoolId, classIds: placed.classIds })
      results.push({ ...base, status, error: '', notices: placed.notices })
    } catch (error) {
      results.push({ ...base, status: 'failed', error: safeError(error, 'The account, profile, or enrollment could not be completed.') })
    }
  }

  const counts = ['created', 'alreadyExisting', 'updated', 'skipped', 'failed']
    .reduce((result, key) => ({ ...result, [key]: results.filter((row) => row.status === key).length }), {})
  return res.status(200).json({ results, counts, newClasses: [...created.values()].map((item) => item.class_name) })
}
