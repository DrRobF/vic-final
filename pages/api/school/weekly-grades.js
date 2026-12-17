import { requireLessonEducator } from '../../../lib/lesson-designer-auth'
import {
  GRADE_SUBJECTS, subjectsForClass, normalizeSubjects, gradeEntry,
  mondayOf, isWeek, completion, slipping,
} from '../../../lib/weekly-grades.mjs'
import { schoolClock } from '../../../lib/assistant-principal-rules.mjs'
import { moduleVerdict } from '../../../lib/school-modules.mjs'

// The weekly gradebook.
//
// Two people, one endpoint, as with the register:
//   A teacher enters the week for the classes they teach, and sees nothing else.
//   A leader sees every class in their school, and can enter for any of them, because somebody has
//   to fill in the week a teacher was out.
//
// Authenticated with requireLessonEducator rather than requirePrincipal: entering grades is a
// teacher's job and most teachers have no ap_entitlement. Using the leader helper would lock out
// exactly the people this screen is for.
//
// SCOPED BY school_id, not by "the only school on the instance". The register and the student list
// still resolve a teacher's school by assuming there is exactly one, and say in their own comments
// that this has to be replaced before a second school is onboarded. classes.school_id now exists,
// so this endpoint does it properly from the start; the other two are a separate change.

export const config = { api: { bodyParser: { sizeLimit: '512kb' } } }

const SUBJECT_SET = new Set(GRADE_SUBJECTS)

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (!['GET', 'POST'].includes(req.method)) {
    res.setHeader('Allow', 'GET, POST')
    return res.status(405).json({ error: 'Method not allowed.' })
  }
  try {
    const auth = await requireLessonEducator(req)
    if (auth.error) return res.status(auth.status).json({ error: auth.error })
    if (!auth.profile?.id) return res.status(403).json({ error: 'An approved school teacher or leader account is required.' })
    const db = auth.admin
    const me = auth.profile.id

    // Who am I here: the whole school, or my own classes?
    const { data: memberships, error: membershipError } = await db.from('ap_memberships')
      .select('school_id, role').eq('auth_user_id', auth.user.id)
    if (membershipError) throw membershipError
    const leader = (memberships || []).find((row) => ['owner', 'principal', 'admin'].includes(String(row.role)))

    // A teacher's school comes from the classes they teach, not from counting the schools on the
    // instance. A teacher who teaches at no school yet has no gradebook, which is the honest answer.
    const { data: myClasses, error: mineError } = await db.from('classes')
      .select('id, class_name, class_code, grade_level, teacher_id, subjects, school_id')
      .eq('teacher_id', me).limit(500)
    if (mineError) throw mineError

    const schoolId = leader?.school_id || (myClasses || []).find((row) => row.school_id)?.school_id || ''
    if (!schoolId) {
      return res.status(403).json({
        error: leader
          ? 'Your account is not attached to a school yet.'
          : 'None of your classes belong to a school yet. Your principal can attach them on the roster screen.',
      })
    }

    let classes
    if (leader) {
      const { data, error } = await db.from('classes')
        .select('id, class_name, class_code, grade_level, teacher_id, subjects, school_id')
        .eq('school_id', schoolId).order('grade_level').limit(500)
      if (error) throw error
      classes = data || []
    } else {
      classes = (myClasses || []).filter((row) => row.school_id === schoolId)
    }

    if (!classes.length) {
      return res.status(403).json({
        error: leader
          ? 'This school has no classes yet. Upload a roster and the classes come with it.'
          : 'You do not teach any classes yet, so there is no week to enter.',
      })
    }

    // Has this school bought the gradebook? Every module asks this the same way. A school with
    // modules_enforced false -- which is every school today, including the founder schools --
    // passes straight through, so this cannot switch anything off that works now.
    const { data: school } = await db.from('ap_schools').select('id, name, time_zone, modules_enforced').eq('id', schoolId).maybeSingle()
    const { data: moduleRows } = await db.from('school_modules')
      .select('module, status, expires_at').eq('school_id', schoolId)
    const verdict = moduleVerdict({ module: 'gradebook', rows: moduleRows || [], enforced: !!school?.modules_enforced })
    if (!verdict.allowed) return res.status(403).json({ error: verdict.reason, module: 'gradebook' })
    const today = schoolClock(new Date(), school?.time_zone || 'America/New_York').date
    const thisWeek = mondayOf(today)

    const asked = req.method === 'GET' ? req.query.week : req.body?.week
    const week = isWeek(asked) ? asked : (typeof asked === 'string' && mondayOf(asked)) || thisWeek
    if (!week) return res.status(400).json({ error: 'That is not a week this gradebook can open.' })
    // Entering next week's grades is not a thing that can have happened.
    if (week > thisWeek) return res.status(400).json({ error: 'That week has not happened yet.' })

    const classIds = classes.map((row) => Number(row.id))
    const { data: enrolments, error: enrolError } = await db.from('enrollments')
      .select('student_id, class_id').in('class_id', classIds).limit(20000)
    if (enrolError) throw enrolError

    const { data: students, error: studentError } = await db.from('users')
      .select('id, name, grade_level, state_student_id')
      .eq('role', 'student').eq('enrollment_status', 'enrolled')
      .in('id', [...new Set((enrolments || []).map((row) => row.student_id))].slice(0, 5000))
      .order('name').limit(5000)
    if (studentError) throw studentError
    const allowedStudents = new Set((students || []).map((row) => row.id))

    // Which subjects this person may enter for a given child. A teacher who shares a class with
    // another teacher enters only their own class's subjects, so two teachers entering the same
    // week cannot overwrite each other's columns.
    const subjectsByClass = new Map(classes.map((row) => [Number(row.id), subjectsForClass(row)]))
    const classesOf = new Map()
    for (const row of enrolments || []) {
      if (!classIds.includes(Number(row.class_id))) continue
      if (!classesOf.has(row.student_id)) classesOf.set(row.student_id, [])
      classesOf.get(row.student_id).push(Number(row.class_id))
    }
    const mayEnter = (studentId, subject) => (classesOf.get(studentId) || [])
      .some((classId) => subjectsByClass.get(classId)?.includes(subject))

    if (req.method === 'POST' && req.body?.action === 'subjects') {
      if (!leader) return res.status(403).json({ error: 'Only a school leader can change what a class is graded on.' })
      const classId = Number(req.body?.classId)
      if (!classIds.includes(classId)) return res.status(403).json({ error: 'That class is not at your school.' })
      const { subjects, error } = normalizeSubjects(req.body?.subjects)
      if (error) return res.status(400).json({ error })
      const { error: saveError } = await db.from('classes').update({ subjects }).eq('id', classId).eq('school_id', schoolId)
      if (saveError) throw saveError
      const row = classes.find((item) => Number(item.id) === classId)
      if (row) row.subjects = subjects
      subjectsByClass.set(classId, subjectsForClass({ subjects }))
    }

    if (req.method === 'POST' && req.body?.action !== 'subjects') {
      const marks = Array.isArray(req.body?.marks) ? req.body.marks : null
      if (!marks) return res.status(400).json({ error: 'Send the grades you are entering.' })
      if (marks.length > 3000) return res.status(400).json({ error: 'That is more grades than one week can hold.' })

      const rows = []
      const clear = []
      for (const mark of marks) {
        const studentId = Number(mark?.studentId)
        const subject = String(mark?.subject || '')
        // Silently skipping a child or a column this person does not own would hide a real bug.
        if (!allowedStudents.has(studentId)) return res.status(403).json({ error: 'One of those children is not in your gradebook. Reload the page and try again.' })
        if (!SUBJECT_SET.has(subject)) return res.status(400).json({ error: 'That is not a subject this gradebook uses.' })
        if (!mayEnter(studentId, subject)) return res.status(403).json({ error: `You do not enter ${subject.replace('_', ' ')} for one of those children.` })

        const entry = gradeEntry(mark)
        if (entry.error) return res.status(400).json({ error: entry.error })
        if (entry.clear) { clear.push({ studentId, subject }); continue }
        rows.push({
          school_id: schoolId, student_id: studentId, week_of: week, subject,
          ...entry.row, recorded_by: me, recorded_at: new Date().toISOString(),
        })
      }

      // Clearing a box puts it back to "not entered", which a teacher genuinely needs: a score
      // typed against the wrong child must be removable, not merely correctable to another wrong
      // number. This removes a grade entry and nothing else -- never a child, never an enrolment.
      for (const item of clear) {
        const { error } = await db.from('student_weekly_grades').delete()
          .eq('school_id', schoolId).eq('week_of', week)
          .eq('student_id', item.studentId).eq('subject', item.subject)
        if (error) throw error
      }
      if (rows.length) {
        const { error } = await db.from('student_weekly_grades')
          .upsert(rows, { onConflict: 'school_id,student_id,week_of,subject' })
        if (error) throw error
      }
    }

    const { data: saved, error: savedError } = await db.from('student_weekly_grades')
      .select('student_id, subject, score, not_graded, note, recorded_by')
      .eq('school_id', schoolId).eq('week_of', week)
      .in('student_id', [...allowedStudents].slice(0, 5000)).limit(20000)
    if (savedError) throw savedError
    const savedBy = new Map((saved || []).map((row) => [`${row.student_id}|${row.subject}`, row]))

    const { data: staff } = await db.from('users').select('id, name').in('role', ['teacher', 'principal']).limit(1000)
    const staffName = new Map((staff || []).map((row) => [row.id, row.name || '']))

    const groups = classes.map((row) => {
      const classId = Number(row.id)
      const subjects = subjectsByClass.get(classId) || []
      const children = (students || [])
        .filter((student) => (classesOf.get(student.id) || []).includes(classId))
        .map((student) => ({
          id: student.id,
          name: student.name || `Student ${student.id}`,
          studentId: student.state_student_id || '',
          grades: Object.fromEntries(subjects.map((subject) => {
            const mark = savedBy.get(`${student.id}|${subject}`)
            return [subject, mark
              ? { score: mark.score === null ? null : Number(mark.score), notGraded: !!mark.not_graded, note: mark.note || '', by: staffName.get(mark.recorded_by) || '' }
              : null]
          })),
        }))
      const rowsForClass = (saved || []).filter((mark) => children.some((child) => child.id === mark.student_id) && subjects.includes(mark.subject))
      return {
        classId,
        name: row.class_name || row.class_code || '',
        teacher: staffName.get(row.teacher_id) || 'No teacher',
        grade: row.grade_level === 0 ? 'Kindergarten' : row.grade_level == null ? 'No grade set' : `Grade ${row.grade_level}`,
        subjects,
        usingDefaultSubjects: !Array.isArray(row.subjects) || !row.subjects.length,
        children,
        progress: completion(children, subjects, rowsForClass),
      }
    }).filter((group) => group.children.length)

    const everyChild = groups.flatMap((group) => group.children)
    const totals = groups.reduce((sum, group) => ({
      done: sum.done + group.progress.done,
      expected: sum.expected + group.progress.expected,
    }), { done: 0, expected: 0 })

    return res.json({
      week,
      thisWeek,
      school: { id: schoolId, name: school?.name || 'School' },
      scope: leader ? 'school' : 'teacher',
      canSetSubjects: !!leader,
      allSubjects: GRADE_SUBJECTS,
      groups,
      summary: {
        children: new Set(everyChild.map((child) => child.id)).size,
        ...totals,
        missing: totals.expected - totals.done,
      },
      // Only the leader gets the slipping list: a teacher is looking at their own children's
      // actual numbers on this screen and does not need the same facts twice.
      slipping: leader ? slipping(everyChild, saved || []).slice(0, 25) : [],
      saved: req.method === 'POST',
    })
  } catch {
    return res.status(503).json({ error: 'Could not open the gradebook. Please try again.' })
  }
}
