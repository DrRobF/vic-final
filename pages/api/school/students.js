import { requirePrincipal, requireSchool } from '../../../lib/assistant-principal-auth'
import { kidPassword } from '../../../lib/kid-password.mjs'
import { enrolledStudentIds, mergeStudents, studentIsAtSchool } from '../../../lib/school-scope.mjs'

// Every student and the username they log in with, in one place.
//
// This was spread across three screens before: classroom rosters showed usernames one
// class at a time, and the accounts page needed a search. A principal asking "what is
// Johnny's login?" should not have to hunt.
//
// SCOPED to the caller's school by classes.school_id and users.school_id. This used to return
// every student on the instance, which would have shown one school's leader another school's
// children and their usernames.
//
// A school's children are those enrolled in its classes, PLUS those on its roster with no class
// yet. The second half is not an edge case here: this screen exists to show who is not ready,
// and a child imported on Monday who gets a timetable on Wednesday is exactly who a principal
// opened it to find.
//
// The password reset below names a child by id, so it checks that child is at this school before
// touching their login. Without that, a leader at any school could reset any child's password
// anywhere by guessing a number.

export const config = { api: { bodyParser: { sizeLimit: '8kb' } } }

const username = email => String(email || '').split('@')[0] || ''

export default async function handler(req, res) {
 res.setHeader('Cache-Control', 'no-store')
 if (!['GET', 'POST'].includes(req.method)) { res.setHeader('Allow', 'GET, POST'); return res.status(405).json({ error: 'Method not allowed.' }) }
 try {
  const auth = await requirePrincipal(req)
  if (auth.error) return res.status(auth.status).json({ error: auth.error })
  const schoolId = req.method === 'GET' ? req.query.schoolId : req.body?.schoolId
  if (!schoolId) return res.status(400).json({ error: 'Choose a school.' })
  const school = await requireSchool(auth, schoolId)
  if (school.error) return res.status(school.status).json({ error: school.error })

  const db = auth.admin

  // This school's classes, and the children in them. Resolved before anything else, because
  // both the read and the password reset depend on knowing who belongs here.
  const { data: schoolClasses, error: scErr } = await db.from('classes')
   .select('id,class_name,class_code,teacher_id,school_id').eq('school_id', schoolId).limit(500)
  if (scErr) throw scErr
  const classIds = (schoolClasses || []).map(c => Number(c.id))
  const { data: enrols, error: enErr } = classIds.length
   ? await db.from('enrollments').select('student_id,class_id').in('class_id', classIds).limit(20000)
   : { data: [], error: null }
  if (enErr) throw enErr
  const enrolledIds = enrolledStudentIds(enrols, classIds)

  // A password cannot be looked up -- Supabase stores a hash, which is how it should be.
  // So the only honest answer to "what is Johnny's password" is to set a new one and show
  // it once. Readable words a child can type, never a random string.
  if (req.method === 'POST') {
   if (req.body?.action !== 'reset_password') return res.status(400).json({ error: 'Unknown action.' })
   const id = Number(req.body?.studentId)
   if (!Number.isSafeInteger(id) || id <= 0) return res.status(400).json({ error: 'Choose a student.' })
   const { data: student, error: findErr } = await db.from('users').select('id,name,email,role,auth_user_id,school_id').eq('id', id).maybeSingle()
   if (findErr) throw findErr
   if (!student || String(student.role).toLowerCase() !== 'student') return res.status(404).json({ error: 'That is not a student account.' })
   // Same answer as "no such child", on purpose: a leader at one school must not be able to
   // discover that a given id exists at another by the shape of the error.
   if (!studentIsAtSchool(student, schoolId, enrolledIds)) return res.status(404).json({ error: 'That is not a student account.' })
   if (!student.auth_user_id) return res.status(409).json({ error: 'That student has no login yet.' })
   const password = kidPassword()
   // Students keep the password they are given: no child should meet a "choose a new
   // password" screen on their way into a lesson.
   const { data: existing } = await db.auth.admin.getUserById(student.auth_user_id)
   const done = await db.auth.admin.updateUserById(student.auth_user_id, {
    password,
    app_metadata: { ...(existing?.user?.app_metadata || {}), must_change_password: false, password_reset_by: auth.user.id, password_reset_at: new Date().toISOString() },
   })
   if (done.error) return res.status(503).json({ error: 'Could not reset that password. Please try again.' })
   return res.json({ success: true, name: student.name || '', username: String(student.email || '').split('@')[0], password })
  }
  const [{ data: placed, error: pErr }, { data: unplaced, error: uErr }] = await Promise.all([
   enrolledIds.length
    ? db.from('users').select('id,name,email,parent_email,auth_user_id').eq('role', 'student').in('id', enrolledIds.slice(0, 2000)).order('name').limit(2000)
    : Promise.resolve({ data: [], error: null }),
   db.from('users').select('id,name,email,parent_email,auth_user_id').eq('role', 'student').eq('school_id', schoolId).order('name').limit(2000),
  ])
  if (pErr || uErr) throw pErr || uErr
  const students = mergeStudents(placed, unplaced)
  const classes = schoolClasses

  // "Has work waiting" is the step that is actually missed: a child can have a login and
  // a class and still open AskVic to an empty Today, because nobody assigned them
  // anything. Assignments are per student, not per class, so this is the real answer.
  const studentIds = students.map(s => s.id)
  const { data: work, error: wErr } = studentIds.length
   ? await db.from('assignments').select('student_id').in('student_id', studentIds.slice(0, 5000)).limit(50000)
   : { data: [], error: null }
  if (wErr) throw wErr
  const hasWork = new Set((work || []).map(a => a.student_id))

  const { data: teachers } = await db.from('users').select('id,name').in('role', ['teacher', 'principal']).limit(1000)
  const teacherName = new Map((teachers || []).map(t => [t.id, t.name]))
  const classById = new Map((classes || []).map(c => [c.id, { name: c.class_name, code: c.class_code, teacher: teacherName.get(c.teacher_id) || '' }]))
  const byStudent = new Map()
  for (const e of enrols || []) {
   const c = classById.get(e.class_id)
   if (!c) continue
   if (!byStudent.has(e.student_id)) byStudent.set(e.student_id, [])
   byStudent.get(e.student_id).push(c)
  }

  return res.json({
   students: (students || []).map(s => {
    const classes = (byStudent.get(s.id) || []).map(c => ({ name: c.name, code: c.code, teacher: c.teacher }))
    // Three things have to be true before a child can do anything in AskVic. Any one of
    // them missing produces the same blank screen, which is why "it isn't working" was
    // impossible to diagnose from the child's end.
    const ready = { login: !!s.auth_user_id, inClass: classes.length > 0, hasWork: hasWork.has(s.id) }
    return {
     id: s.id,
     name: s.name || '',
     username: username(s.email),
     parentEmail: s.parent_email || '',
     classes,
     ready,
     allSet: ready.login && ready.inClass && ready.hasWork,
    }
   }),
  })
 } catch { return res.status(503).json({ error: 'Could not read your student list. Please try again.' }) }
}
