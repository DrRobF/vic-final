import { requireLessonEducator } from '../../../lib/lesson-designer-auth'
import { resolveSchoolId } from '../../../lib/school-scope.mjs'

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

const STATUSES = ['present', 'absent', 'tardy', 'excused', 'early_out', 'remote']
const isDay = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v))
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

  const day = isDay(req.method === 'GET' ? req.query.day : req.body?.day)
   ? (req.method === 'GET' ? req.query.day : req.body.day)
   : new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' })

  if (req.method === 'POST') {
   // A register cannot be taken for a day that has not happened. Correcting the past is
   // normal and allowed; predicting the future is not.
   const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' })
   if (day > today) return res.status(400).json({ error: 'That day has not happened yet.' })

   const marks = Array.isArray(req.body?.marks) ? req.body.marks : null
   if (!marks) return res.status(400).json({ error: 'Send the children you are marking.' })
   if (marks.length > 2000) return res.status(400).json({ error: 'That is more children than one register can hold.' })

   const rows = [], clear = []
   for (const m of marks) {
    const id = Number(m?.studentId)
    // Silently skipping a child another teacher owns would hide a real bug, so this refuses.
    if (!allowedStudents.has(id)) return res.status(403).json({ error: 'One of those children is not on your register. Reload the page and try again.' })
    const status = String(m?.status || '')
    if (status === '') { clear.push(id); continue }
    if (!STATUSES.includes(status)) return res.status(400).json({ error: 'That is not a mark this register uses.' })
    rows.push({
     school_id: schoolId, student_id: id, day, status,
     note: String(m?.note || '').slice(0, 300),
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

  const { data: marks, error: aErr } = await db.from('student_attendance')
   .select('student_id, status, note, recorded_by, recorded_at')
   .eq('school_id', schoolId).eq('day', day)
   .in('student_id', [...allowedStudents].slice(0, 5000))
  if (aErr) throw aErr
  const markBy = new Map((marks || []).map(m => [m.student_id, m]))

  const { data: staff } = await db.from('users').select('id, name').in('role', ['teacher', 'principal']).limit(1000)
  const staffName = new Map((staff || []).map(t => [t.id, t.name || '']))

  const classOf = new Map()
  for (const e of enrols || []) if (classIds.includes(Number(e.class_id))) classOf.set(e.student_id, Number(e.class_id))

  const groups = allowedClasses.map(c => ({
   classId: Number(c.id),
   name: c.class_name || c.class_code || '',
   teacher: staffName.get(c.teacher_id) || 'No teacher',
   grade: gradeLabel(c.grade_level),
   children: (students || []).filter(s => classOf.get(s.id) === Number(c.id)).map(s => {
    const m = markBy.get(s.id)
    return {
     id: s.id, name: s.name || `Student ${s.id}`, studentId: s.state_student_id || '',
     status: m?.status || null, note: m?.note || '',
     markedBy: m ? (staffName.get(m.recorded_by) || '') : '',
    }
   }),
  })).filter(g => g.children.length)

  const all = groups.flatMap(g => g.children)
  return res.json({
   day, scope: leader ? 'school' : 'homeroom', canMarkAnyone: !!leader,
   groups,
   summary: {
    children: all.length,
    notTaken: all.filter(c => !c.status).length,
    present: all.filter(c => c.status === 'present').length,
    absent: all.filter(c => c.status === 'absent').length,
    other: all.filter(c => c.status && !['present', 'absent'].includes(c.status)).length,
   },
   saved: req.method === 'POST',
  })
 } catch { return res.status(503).json({ error: 'Could not open the register. Please try again.' }) }
}
