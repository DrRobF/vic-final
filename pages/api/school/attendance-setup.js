import { requirePrincipal, requireSchool } from '../../../lib/assistant-principal-auth'
import { moduleVerdict } from '../../../lib/school-modules.mjs'
import { schoolClock } from '../../../lib/assistant-principal-rules.mjs'
import { enrolledStudentIds, mergeStudents } from '../../../lib/school-scope.mjs'
import {
 validateClosure, validateMonitoring, parseBaselines, baselineRowsFor,
} from '../../../lib/attendance-setup.mjs'

// Attendance setup: closures, the counting period, and history from before AskVic.
//
// Leader only. These three settings decide what every absence number in the school means, so they
// are not something a teacher changes from their own register screen.
//
// SCOPED by school_id throughout, and gated on the attendance module.

export const config = { api: { bodyParser: { sizeLimit: '2mb' } } }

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
  const { admin: db, schoolId, profile } = scoped
  const me = profile?.id || auth.profile?.id || null

  const { data: school } = await db.from('ap_schools')
   .select('id, name, time_zone, modules_enforced').eq('id', schoolId).maybeSingle()
  const { data: moduleRows } = await db.from('school_modules')
   .select('module, status, expires_at').eq('school_id', schoolId)
  const licence = moduleVerdict({ module: 'attendance', rows: moduleRows || [], enforced: !!school?.modules_enforced })
  if (!licence.allowed) return res.status(403).json({ error: licence.reason, module: 'attendance' })

  const today = schoolClock(new Date(), school?.time_zone || 'America/New_York').date

  // This school's children, for matching an import against. Same rule as everywhere else:
  // enrolled in one of its classes, or on its roster with no class yet.
  const { data: schoolClasses } = await db.from('classes').select('id').eq('school_id', schoolId).limit(500)
  const classIds = (schoolClasses || []).map(c => Number(c.id))
  const { data: enrols } = classIds.length
   ? await db.from('enrollments').select('student_id, class_id').in('class_id', classIds).limit(20000)
   : { data: [] }
  const enrolledIds = enrolledStudentIds(enrols, classIds)
  const [{ data: placed }, { data: unplaced }] = await Promise.all([
   enrolledIds.length
    ? db.from('users').select('id, name, email, state_student_id').eq('role', 'student').eq('enrollment_status', 'enrolled').in('id', enrolledIds.slice(0, 5000)).limit(5000)
    : Promise.resolve({ data: [] }),
   db.from('users').select('id, name, email, state_student_id').eq('role', 'student').eq('enrollment_status', 'enrolled').eq('school_id', schoolId).limit(5000),
  ])
  const students = mergeStudents(placed, unplaced)
  const roster = students.map(s => ({
   id: s.id,
   name: s.name || `Student ${s.id}`,
   studentId: s.state_student_id || '',
   username: String(s.email || '').split('@')[0] || '',
  }))

  let preview = null

  if (req.method === 'POST') {
   const action = String(req.body?.action || '')

   if (action === 'add_closure') {
    const { row, error } = validateClosure({ day: req.body?.day, reason: req.body?.reason })
    if (error) return res.status(400).json({ error })
    const { error: saveError } = await db.from('school_closures')
     .upsert({ school_id: schoolId, ...row }, { onConflict: 'school_id,day' })
    if (saveError) throw saveError

   } else if (action === 'remove_closure') {
    // Removes a calendar entry, never a child's record.
    const { error } = await db.from('school_closures').delete()
     .eq('school_id', schoolId).eq('day', String(req.body?.day || ''))
    if (error) throw error

   } else if (action === 'set_monitoring') {
    const { row, error } = validateMonitoring({ startsOn: req.body?.startsOn, label: req.body?.label, today })
    if (error) return res.status(400).json({ error })
    const { error: saveError } = await db.from('school_attendance_monitoring')
     .upsert({ school_id: schoolId, ...row }, { onConflict: 'school_id,starts_on' })
    if (saveError) throw saveError

   } else if (action === 'remove_monitoring') {
    const { error } = await db.from('school_attendance_monitoring').delete()
     .eq('school_id', schoolId).eq('starts_on', String(req.body?.startsOn || ''))
    if (error) throw error

   } else if (action === 'preview_baselines' || action === 'save_baselines') {
    const parsed = parseBaselines({ rows: req.body?.rows, roster, today })
    if (parsed.error) return res.status(400).json({ error: parsed.error })
    preview = parsed
    if (action === 'save_baselines') {
     const writes = baselineRowsFor(parsed.rows, schoolId, req.body?.source)
     if (!writes.length) return res.status(400).json({ error: 'None of those rows could be matched to a child.' })
     const { error } = await db.from('student_attendance_baselines')
      .upsert(writes, { onConflict: 'school_id,student_id' })
     if (error) throw error
    }

   } else if (action === 'remove_baseline') {
    // Removes the imported history for one child. Their AskVic marks are untouched.
    const studentId = Number(req.body?.studentId)
    if (!roster.some(r => r.id === studentId)) return res.status(403).json({ error: 'That child is not at your school.' })
    const { error } = await db.from('student_attendance_baselines').delete()
     .eq('school_id', schoolId).eq('student_id', studentId)
    if (error) throw error

   } else {
    return res.status(400).json({ error: 'That is not something this screen can do.' })
   }
  }

  const [{ data: closures }, { data: monitoring }, { data: baselines }] = await Promise.all([
   db.from('school_closures').select('day, reason').eq('school_id', schoolId).order('day', { ascending: false }).limit(400),
   db.from('school_attendance_monitoring').select('starts_on, label').eq('school_id', schoolId).order('starts_on', { ascending: false }).limit(50),
   db.from('student_attendance_baselines')
    .select('student_id, prior_absences, prior_unexcused, coverage_through, classification_known, source')
    .eq('school_id', schoolId).limit(5000),
  ])

  const nameOf = new Map(roster.map(r => [r.id, r.name]))
  return res.json({
   today,
   school: { id: schoolId, name: school?.name || 'School' },
   childCount: roster.length,
   closures: closures || [],
   monitoring: monitoring || [],
   // The live period is the most recent one. A school that has never set one counts from the
   // beginning, which needs no setup to work.
   monitoringStart: monitoring?.[0]?.starts_on || '',
   baselines: (baselines || []).map(b => ({
    studentId: b.student_id,
    name: nameOf.get(b.student_id) || `Student ${b.student_id}`,
    priorAbsences: b.prior_absences,
    priorUnexcused: b.prior_unexcused,
    classificationKnown: b.classification_known,
    coverageThrough: b.coverage_through,
    source: b.source || '',
   })).sort((a, b) => b.priorAbsences - a.priorAbsences || a.name.localeCompare(b.name)),
   preview,
   saved: req.method === 'POST',
  })
 } catch {
  return res.status(503).json({ error: 'Could not open attendance setup. Please try again.' })
 }
}
