import { requireLessonEducator } from '../../../lib/lesson-designer-auth'
import { resolveSchoolId } from '../../../lib/school-scope.mjs'
import { moduleVerdict } from '../../../lib/school-modules.mjs'
import { schoolClock } from '../../../lib/assistant-principal-rules.mjs'
import {
 markEntry, countsFor, thresholdFor, classProgress, watchList, pendingDocumentation,
 isSchoolDay, isDay as isValidDay,
} from '../../../lib/student-attendance-rules.mjs'

// Taking the register.
//
// Two kinds of person use this, and they are not the same job:
//   A homeroom teacher marks their own children, and should see nothing else.
//   The office and the principals mark anybody, because somebody has to fix the day a
//   teacher is out, a child arrives at 11, or a register was never taken at all.
//
// Authenticated with requireLessonEducator rather than requirePrincipal: a homeroom teacher
// is a teacher, not a licensed school leader, and six of them here have no ap_entitlement.
// Using the leader helper would have locked out exactly the people who take the register.
//
// NO ROW MEANS NOT TAKEN. The staff board treats a missing check-in as absent. For children
// this does the opposite on purpose: nothing here infers that a child was absent. An adult
// who looked at the room marks them. "Not taken" and "present" are different facts and the
// office needs to tell them apart, so an unmarked child comes back with status null.
//
// SCOPED by classes.school_id. A leader's school comes from their ap_memberships row; a homeroom
// teacher has no membership, so theirs comes from the classes they teach.
//
// This used to resolve a teacher's school by counting the schools on the instance and refusing if
// there was more than one -- honest while AskVic had one school, and a hard stop for every teacher
// the day a second one signed up. A teacher whose classes belong to no school now gets told to ask
// their principal, which is a thing they can act on.

export const config = { api: { bodyParser: { sizeLimit: '256kb' } } }

const isDay = isValidDay
const gradeLabel = g => (g === 0 ? 'Kindergarten' : g == null ? 'No grade set' : `Grade ${g}`)

export default async function handler(req, res) {
 res.setHeader('Cache-Control', 'no-store')
 if (!['GET', 'POST'].includes(req.method)) { res.setHeader('Allow', 'GET, POST'); return res.status(405).json({ error: 'Method not allowed.' }) }
 try {
  const auth = await requireLessonEducator(req)
  if (auth.error) return res.status(auth.status).json({ error: auth.error })
  if (!auth.profile?.id) return res.status(403).json({ error: 'An approved school teacher or leader account is required.' })
  const db = auth.admin
  const me = auth.profile.id

  // Who am I here: the whole school, or one homeroom?
  const { data: memberships, error: mErr } = await db.from('ap_memberships')
   .select('school_id, role').eq('auth_user_id', auth.user.id)
  if (mErr) throw mErr
  const leader = (memberships || []).find(m => ['owner', 'principal', 'admin'].includes(String(m.role)))

  // A teacher's school comes from the classes they teach, never from counting the schools on
  // the instance.
  const { data: myClasses, error: mcErr } = await db.from('classes')
   .select('id, school_id').eq('teacher_id', me).limit(500)
  if (mcErr) throw mcErr
  const schoolId = resolveSchoolId({ membership: leader, classes: myClasses })
  if (!schoolId) {
   return res.status(403).json({
    error: leader
     ? 'Your account is not attached to a school yet.'
     : 'None of your classes belong to a school yet. Ask your principal to attach them.',
   })
  }

  // The homerooms this person may mark, at this school only.
  const { data: homerooms, error: hErr } = await db.from('classes')
   .select('id, class_name, class_code, teacher_id, grade_level, school_id')
   .eq('is_homeroom', true).eq('school_id', schoolId).limit(500)
  if (hErr) throw hErr
  const mine = (homerooms || []).filter(c => Number(c.teacher_id) === Number(me))
  const allowedClasses = leader ? (homerooms || []) : mine

  if (!allowedClasses.length) {
   return res.status(403).json({
    error: leader
     ? 'No homerooms have been set yet. A school leader sets them on the Homerooms screen first.'
     : 'You are not the homeroom teacher for any class, so you have no register to take. Your principal can change that on the Homerooms screen.',
   })
  }

  const classIds = allowedClasses.map(c => Number(c.id))
  const { data: enrols, error: eErr } = await db.from('enrollments')
   .select('student_id, class_id').in('class_id', classIds).limit(20000)
  if (eErr) throw eErr

  const { data: students, error: stErr } = await db.from('users')
   .select('id, name, grade_level, state_student_id')
   .eq('role', 'student').eq('enrollment_status', 'enrolled')
   .in('id', [...new Set((enrols || []).map(e => e.student_id))].slice(0, 5000))
   .order('name').limit(5000)
  if (stErr) throw stErr
  const allowedStudents = new Set((students || []).map(s => s.id))

  // Has this school bought attendance? Schools with modules_enforced false -- which is every
  // school today -- pass straight through.
  const { data: school } = await db.from('ap_schools')
   .select('id, name, time_zone, modules_enforced').eq('id', schoolId).maybeSingle()
  const { data: moduleRows } = await db.from('school_modules')
   .select('module, status, expires_at').eq('school_id', schoolId)
  const licence = moduleVerdict({ module: 'attendance', rows: moduleRows || [], enforced: !!school?.modules_enforced })
  if (!licence.allowed) return res.status(403).json({ error: licence.reason, module: 'attendance' })

  // The school's own clock, not Eastern. A register is about what day it is where the children
  // are, and AskVic already stores each school's time zone for the staff kiosk.
  const today = schoolClock(new Date(), school?.time_zone || 'America/New_York').date

  const day = isDay(req.method === 'GET' ? req.query.day : req.body?.day)
   ? (req.method === 'GET' ? req.query.day : req.body.day)
   : today

  const { data: closureRows } = await db.from('school_closures')
   .select('day, reason').eq('school_id', schoolId).limit(400)
  const closures = (closureRows || []).map(row => row.day)

  if (req.method === 'POST') {
   // A register cannot be taken for a day that has not happened. Correcting the past is
   // normal and allowed; predicting the future is not.
   if (day > today) return res.status(400).json({ error: 'That day has not happened yet.' })

   const action = String(req.body?.action || 'marks')

   // Submitting says "this room is done for today". Finalising says "this is the school's
   // record" and is what makes a mark count toward a threshold, so only a leader may do it --
   // a teacher finalising their own room would let one person both make and confirm the
   // number a truancy letter is built on.
   if (action === 'submit' || action === 'finalize') {
    const classId = Number(req.body?.classId)
    if (!classIds.includes(classId)) return res.status(403).json({ error: 'That class is not on your register.' })
    if (action === 'finalize' && !leader) return res.status(403).json({ error: 'Only the office or a principal can finalise a day.' })
    const now = new Date().toISOString()
    const patch = action === 'submit'
     ? { submitted_at: now, submitted_by: me }
     : { finalized_at: now, finalized_by: me }
    const { error } = await db.from('student_attendance_days')
     .upsert({ school_id: schoolId, class_id: classId, day, ...patch }, { onConflict: 'school_id,class_id,day' })
    if (error) throw error

    // Finalising the day stamps the marks in it. Thresholds read finalized_at, so this is the
    // moment a provisional mark becomes part of a child's record.
    if (action === 'finalize') {
     const inClass = (enrols || []).filter(e => Number(e.class_id) === classId).map(e => e.student_id)
     if (inClass.length) {
      const { error: stampError } = await db.from('student_attendance')
       .update({ finalized_at: now, finalized_by: me })
       .eq('school_id', schoolId).eq('day', day).in('student_id', inClass).is('finalized_at', null)
      if (stampError) throw stampError
     }
    }
   } else {
    const marks = Array.isArray(req.body?.marks) ? req.body.marks : null
    if (!marks) return res.status(400).json({ error: 'Send the children you are marking.' })
    if (marks.length > 2000) return res.status(400).json({ error: 'That is more children than one register can hold.' })

    const rows = [], clear = []
    for (const m of marks) {
     const id = Number(m?.studentId)
     // Silently skipping a child another teacher owns would hide a real bug, so this refuses.
     if (!allowedStudents.has(id)) return res.status(403).json({ error: 'One of those children is not on your register. Reload the page and try again.' })
     const entry = markEntry({
      mark: m?.status, documentationStatus: m?.documentationStatus,
      documentationMethod: m?.documentationMethod, documentationReceivedOn: m?.documentationReceivedOn,
      note: m?.note,
     })
     if (entry.error) return res.status(400).json({ error: entry.error })
     if (entry.clear) { clear.push(id); continue }
     rows.push({
      school_id: schoolId, student_id: id, day, ...entry.row,
      recorded_by: me, recorded_at: new Date().toISOString(),
     })
    }
   // Clearing a mark puts the child back to "not taken", which is a real state a teacher
   // needs: a mark made on the wrong child should not have to become a wrong mark.
    if (clear.length) {
     const { error } = await db.from('student_attendance').delete()
      .eq('school_id', schoolId).eq('day', day).in('student_id', clear)
     if (error) throw error
    }
    if (rows.length) {
     const { error } = await db.from('student_attendance')
      .upsert(rows, { onConflict: 'school_id,student_id,day' })
     if (error) throw error
    }
   }
  }

  const studentIds = [...allowedStudents].slice(0, 5000)

  // Every mark for these children, not just today's: a threshold is a fact about a year, and the
  // register screen is where the office notices it.
  const { data: allMarks, error: aErr } = await db.from('student_attendance')
   .select('student_id, day, status, documentation_status, documentation_method, documentation_received_on, note, recorded_by, finalized_at')
   .eq('school_id', schoolId).in('student_id', studentIds).limit(40000)
  if (aErr) throw aErr
  const marks = (allMarks || []).filter(m => m.day === day)
  const markBy = new Map(marks.map(m => [m.student_id, m]))
  const marksByStudent = new Map()
  for (const m of allMarks || []) {
   if (!marksByStudent.has(m.student_id)) marksByStudent.set(m.student_id, [])
   marksByStudent.get(m.student_id).push(m)
  }

  const { data: baselineRows } = await db.from('student_attendance_baselines')
   .select('student_id, prior_absences, prior_unexcused, coverage_through, classification_known')
   .eq('school_id', schoolId).in('student_id', studentIds).limit(5000)
  const baselineBy = new Map((baselineRows || []).map(b => [b.student_id, b]))

  // The most recent monitoring period is the live one. A school that has never set one counts
  // from the beginning, which is the right default and needs no setup to work.
  const { data: monitoringRows } = await db.from('school_attendance_monitoring')
   .select('starts_on, label').eq('school_id', schoolId).order('starts_on', { ascending: false }).limit(1)
  const monitoringStart = monitoringRows?.[0]?.starts_on || ''

  const { data: dayRows } = await db.from('student_attendance_days')
   .select('class_id, submitted_at, submitted_by, finalized_at, finalized_by')
   .eq('school_id', schoolId).eq('day', day).limit(500)
  const dayBy = new Map((dayRows || []).map(d => [Number(d.class_id), d]))

  const { data: staff } = await db.from('users').select('id, name').in('role', ['teacher', 'principal']).limit(1000)
  const staffName = new Map((staff || []).map(t => [t.id, t.name || '']))

  const classOf = new Map()
  for (const e of enrols || []) if (classIds.includes(Number(e.class_id))) classOf.set(e.student_id, Number(e.class_id))

  const markedToday = new Set(marks.map(m => m.student_id))

  const groups = allowedClasses.map(c => {
   const classId = Number(c.id)
   const children = (students || []).filter(s => classOf.get(s.id) === classId).map(s => {
    const m = markBy.get(s.id)
    const counts = countsFor({
     marks: marksByStudent.get(s.id) || [],
     baseline: baselineBy.get(s.id) || null,
     monitoringStart,
    })
    return {
     id: s.id, name: s.name || `Student ${s.id}`, studentId: s.state_student_id || '',
     status: m?.status || null, note: m?.note || '',
     documentationStatus: m?.documentation_status || 'none',
     documentationMethod: m?.documentation_method || '',
     documentationReceivedOn: m?.documentation_received_on || '',
     finalized: !!m?.finalized_at,
     markedBy: m ? (staffName.get(m.recorded_by) || '') : '',
     counts,
     threshold: thresholdFor(counts.monitoringAbsences),
    }
   })
   return {
    classId,
    name: c.class_name || c.class_code || '',
    teacher: staffName.get(c.teacher_id) || 'No teacher',
    grade: gradeLabel(c.grade_level),
    children,
    progress: classProgress({ children, marked: markedToday, day: dayBy.get(classId) }),
   }
  }).filter(g => g.children.length)

  const all = groups.flatMap(g => g.children)
  const schoolDay = isSchoolDay(day, closures)
  return res.json({
   day, today, schoolDay,
   closureReason: (closureRows || []).find(row => row.day === day)?.reason || '',
   monitoringStart,
   scope: leader ? 'school' : 'homeroom',
   canMarkAnyone: !!leader,
   canFinalize: !!leader,
   school: { id: schoolId, name: school?.name || 'School' },
   groups,
   summary: {
    children: all.length,
    notTaken: all.filter(c => !c.status).length,
    present: all.filter(c => c.status === 'present').length,
    absent: all.filter(c => c.status === 'absent').length,
    other: all.filter(c => c.status && !['present', 'absent'].includes(c.status)).length,
    roomsToSubmit: groups.filter(g => g.progress.state !== 'submitted' && g.progress.state !== 'finalized').length,
    roomsToFinalize: groups.filter(g => g.progress.state === 'submitted').length,
    watch3: all.filter(c => c.threshold === 3).length,
    watch5: all.filter(c => c.threshold === 5).length,
    watch10: all.filter(c => c.threshold === 10).length,
   },
   // The office works from these two lists; a teacher is already looking at their own children.
   watchList: leader
    ? watchList(all).slice(0, 40).map(c => ({ id: c.id, name: c.name, absences: c.counts.monitoringAbsences, unexcused: c.counts.unexcused, pending: c.counts.pending, threshold: c.threshold, classificationKnown: c.counts.classificationKnown }))
    : [],
   awaitingNotes: leader ? pendingDocumentation(allMarks || [], students || []).slice(0, 60) : [],
   saved: req.method === 'POST',
  })
 } catch { return res.status(503).json({ error: 'Could not open the register. Please try again.' }) }
}
