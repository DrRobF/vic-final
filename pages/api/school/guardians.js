import { requirePrincipal, requireSchool } from '../../../lib/assistant-principal-auth'
import { moduleVerdict } from '../../../lib/school-modules.mjs'
import { enrolledStudentIds, mergeStudents } from '../../../lib/school-scope.mjs'
import { guardianEntry, familyRows, unlinkedFromRoster, normalizeEmail, RELATIONSHIPS } from '../../../lib/family-access.mjs'

// Who may see which child. Leader only.
//
// This is the screen that decides what the family portal shows, so it is deliberately not
// something a teacher can change from a class list. Linking the wrong grown-up to a child is the
// one mistake in this whole module a school does not get a second chance at.

export const config = { api: { bodyParser: { sizeLimit: '1mb' } } }

export default async function handler(req, res) {
 res.setHeader('Cache-Control', 'no-store')
 if (!['GET', 'POST'].includes(req.method)) {
  res.setHeader('Allow', 'GET, POST')
  return res.status(405).json({ error: 'Method not allowed.' })
 }
 try {
  const auth = await requirePrincipal(req)
  if (auth.error) return res.status(auth.status).json({ error: auth.error })
  const scoped = await requireSchool(auth, req.method === 'GET' ? req.query.schoolId : req.body?.schoolId)
  if (scoped.error) return res.status(scoped.status).json({ error: scoped.error })
  const { admin: db, schoolId } = scoped
  const me = scoped.profile?.id || auth.profile?.id || null

  const { data: school } = await db.from('ap_schools').select('id, name, modules_enforced').eq('id', schoolId).maybeSingle()
  const { data: moduleRows } = await db.from('school_modules').select('module, status, expires_at').eq('school_id', schoolId)
  const licence = moduleVerdict({ module: 'family', rows: moduleRows || [], enforced: !!school?.modules_enforced })
  if (!licence.allowed) return res.status(403).json({ error: licence.reason, module: 'family' })

  // This school's children, same rule as everywhere: in its classes, or on its roster.
  const { data: schoolClasses } = await db.from('classes').select('id').eq('school_id', schoolId).limit(500)
  const classIds = (schoolClasses || []).map(c => Number(c.id))
  const { data: enrols } = classIds.length
   ? await db.from('enrollments').select('student_id, class_id').in('class_id', classIds).limit(20000)
   : { data: [] }
  const enrolledIds = enrolledStudentIds(enrols, classIds)
  const [{ data: placed }, { data: unplaced }] = await Promise.all([
   enrolledIds.length
    ? db.from('users').select('id, name, state_student_id, parent_email').eq('role', 'student').eq('enrollment_status', 'enrolled').in('id', enrolledIds.slice(0, 5000)).limit(5000)
    : Promise.resolve({ data: [] }),
   db.from('users').select('id, name, state_student_id, parent_email').eq('role', 'student').eq('enrollment_status', 'enrolled').eq('school_id', schoolId).limit(5000),
  ])
  const students = mergeStudents(placed, unplaced).map(s => ({
   id: s.id,
   name: s.name || `Student ${s.id}`,
   studentId: s.state_student_id || '',
   rosterEmail: s.parent_email || '',
  }))
  const studentIds = new Set(students.map(s => s.id))

  if (req.method === 'POST') {
   const action = String(req.body?.action || '')
   const studentId = Number(req.body?.studentId)

   if (action === 'link' || action === 'set_access' || action === 'unlink') {
    if (!studentIds.has(studentId)) return res.status(403).json({ error: 'That child is not at your school.' })
   }

   if (action === 'link') {
    const { row, error } = guardianEntry(req.body || {})
    if (error) return res.status(400).json({ error })
    const { error: saveError } = await db.from('student_guardians').upsert({
     school_id: schoolId, student_id: studentId, ...row, can_view: true, created_by: me,
    }, { onConflict: 'school_id,student_id,email' })
    if (saveError) throw saveError

   } else if (action === 'set_access') {
    const email = normalizeEmail(req.body?.email)
    if (!email) return res.status(400).json({ error: 'Which guardian?' })
    // can_view rather than a delete: a separated parent whose access is withdrawn is something
    // schools handle carefully and sometimes reverse, and the record of who was linked matters.
    const { error } = await db.from('student_guardians')
     .update({ can_view: req.body?.canView === true })
     .eq('school_id', schoolId).eq('student_id', studentId).eq('email', email)
    if (error) throw error

   } else if (action === 'unlink') {
    const email = normalizeEmail(req.body?.email)
    if (!email) return res.status(400).json({ error: 'Which guardian?' })
    // Removes a link. The child, their record and the guardian's own account are untouched.
    const { error } = await db.from('student_guardians').delete()
     .eq('school_id', schoolId).eq('student_id', studentId).eq('email', email)
    if (error) throw error

   } else if (action === 'link_from_roster') {
    const { data: existing } = await db.from('student_guardians')
     .select('student_id, email').eq('school_id', schoolId).limit(20000)
    const pending = unlinkedFromRoster(students, existing || [])
    if (!pending.length) return res.status(400).json({ error: 'Every guardian email on the roster is already linked.' })
    const { error } = await db.from('student_guardians').upsert(
     pending.map(p => ({ school_id: schoolId, student_id: p.studentId, email: p.email, can_view: true, created_by: me })),
     { onConflict: 'school_id,student_id,email' },
    )
    if (error) throw error

   } else {
    return res.status(400).json({ error: 'That is not something this screen can do.' })
   }
  }

  const { data: links } = await db.from('student_guardians')
   .select('student_id, email, name, relationship, can_view, linked_at')
   .eq('school_id', schoolId).limit(20000)

  const rows = familyRows(students, links || [])
  return res.json({
   school: { id: schoolId, name: school?.name || 'School' },
   relationships: RELATIONSHIPS,
   families: rows,
   fromRoster: unlinkedFromRoster(students, links || []),
   summary: {
    children: students.length,
    withGuardian: rows.filter(r => r.guardians.some(g => g.canView)).length,
    signedIn: rows.filter(r => r.guardians.some(g => g.linked)).length,
    withoutGuardian: rows.filter(r => !r.guardians.some(g => g.canView)).length,
   },
   saved: req.method === 'POST',
  })
 } catch {
  return res.status(503).json({ error: 'Could not open the family list. Please try again.' })
 }
}
