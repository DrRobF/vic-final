import { requirePrincipal, requireSchool } from '../../../lib/assistant-principal-auth'
import { enrolledStudentIds, mergeStudents } from '../../../lib/school-scope.mjs'

// Which class owns a child's day.
//
// Attendance is taken once per child per day, so exactly one of a child's classes has to be
// the homeroom. In K-2 here that is trivial -- one teacher takes them for everything. In 3-6
// three teachers share a child, and the school has to say which one. Another school will
// departmentalise differently again, so this screen asks rather than assumes.
//
// The rule this endpoint enforces, and the reason it exists rather than a checkbox writing
// straight to the table: a child must never end up in two homerooms. That cannot be a
// database constraint, because it is a property of enrollments and not of any single row.
// So it is checked here, before the write, and a save that would break it is refused with
// the children named -- not saved and then reported.
//
// SCOPED to the caller's school by classes.school_id. This used to read every class there was,
// which was the most dangerous of the three single-school assumptions: the save below writes the
// whole set at once -- the classes you name become homerooms and every other class stops being
// one -- so School A saving its homerooms would have switched off School B's, and School B's
// register would have emptied the next morning with nobody able to see why.
//
// Classes with no school_id are not visible here. That is deliberate: a class nobody has placed
// is not silently handed to whichever leader opens this screen first.

export const config = { api: { bodyParser: { sizeLimit: '32kb' } } }

const gradeLabel = g => (g === 0 ? 'Kindergarten' : g == null ? 'No grade set' : `Grade ${g}`)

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

  // Only a school leader sets homerooms. A teacher marking their own register is a different
  // screen; deciding whose register a child appears on is a leadership call.
  if (!['owner', 'principal', 'admin'].includes(String(school.role))) {
   return res.status(403).json({ error: 'Only a school leader or the office can set homerooms.' })
  }

  const db = auth.admin

  async function load() {
   const { data: classes, error: cErr } = await db.from('classes')
    .select('id,class_name,class_code,teacher_id,grade_level,is_homeroom,school_id')
    .eq('school_id', schoolId).limit(500)
   if (cErr) throw cErr
   const classIds = (classes || []).map(c => Number(c.id))

   const { data: enrols, error: eErr } = classIds.length
    ? await db.from('enrollments').select('student_id,class_id').in('class_id', classIds).limit(20000)
    : { data: [], error: null }
   if (eErr) throw eErr

   // This school's enrolled children: those in its classes, plus those on its roster who have
   // no class yet -- the second half is who this screen exists to surface.
   const enrolledIds = enrolledStudentIds(enrols, classIds)
   const [{ data: placed, error: pErr }, { data: unplaced, error: uErr }, { data: staff, error: sErr }] = await Promise.all([
    enrolledIds.length
     ? db.from('users').select('id,name,grade_level').eq('role', 'student').eq('enrollment_status', 'enrolled').in('id', enrolledIds.slice(0, 5000)).limit(5000)
     : Promise.resolve({ data: [], error: null }),
    db.from('users').select('id,name,grade_level').eq('role', 'student').eq('enrollment_status', 'enrolled').eq('school_id', schoolId).limit(5000),
    db.from('users').select('id,name').in('role', ['teacher', 'principal']).limit(1000),
   ])
   if (pErr || uErr || sErr) throw pErr || uErr || sErr

   return { classes: classes || [], enrols: enrols || [], staff: staff || [], students: mergeStudents(placed, unplaced) }
  }

  // How many homerooms each enrolled child would have, given a set of homeroom class ids.
  // Used both to report the current state and to vet a proposed one.
  function homeroomCounts({ enrols, students }, homeroomIds) {
   const flagged = new Set(homeroomIds.map(Number))
   const enrolled = new Set(students.map(s => s.id))
   const counts = new Map(students.map(s => [s.id, 0]))
   for (const e of enrols) {
    if (!flagged.has(Number(e.class_id)) || !enrolled.has(e.student_id)) continue
    counts.set(e.student_id, (counts.get(e.student_id) || 0) + 1)
   }
   return counts
  }

  if (req.method === 'POST') {
   const ids = Array.isArray(req.body?.classIds) ? req.body.classIds.map(Number).filter(Number.isSafeInteger) : null
   if (!ids) return res.status(400).json({ error: 'Send the classes that should be homerooms.' })
   if (ids.length > 200) return res.status(400).json({ error: 'That is more homerooms than a school can have.' })

   const data = await load()
   const known = new Set(data.classes.map(c => Number(c.id)))
   const unknown = ids.filter(id => !known.has(id))
   if (unknown.length) return res.status(400).json({ error: 'One of those classes no longer exists. Reload the page and try again.' })

   // The check that makes this endpoint worth having.
   const counts = homeroomCounts(data, ids)
   const nameById = new Map(data.students.map(s => [s.id, s.name || `Student ${s.id}`]))
   const doubled = [...counts.entries()].filter(([, n]) => n > 1).map(([id]) => nameById.get(id))
   if (doubled.length) {
    const shown = doubled.slice(0, 5).join(', ')
    const more = doubled.length > 5 ? ` and ${doubled.length - 5} more` : ''
    return res.status(409).json({
     error: `Not saved. ${doubled.length === 1 ? 'This child would have' : 'These children would have'} two homerooms: ${shown}${more}. Attendance is taken once a day, so each child needs exactly one.`,
    })
   }

   // Write the whole set: the classes named become homerooms, every other class at THIS school
   // stops being one. data.classes is scoped to the caller's school, so turnOff cannot reach
   // another school's rooms, and the .eq('school_id') on both writes makes that true at the
   // database rather than only in the list we built.
   const allIds = data.classes.map(c => Number(c.id))
   const turnOff = allIds.filter(id => !ids.includes(id))
   if (turnOff.length) {
    const { error } = await db.from('classes').update({ is_homeroom: false }).eq('school_id', schoolId).in('id', turnOff)
    if (error) throw error
   }
   if (ids.length) {
    const { error } = await db.from('classes').update({ is_homeroom: true }).eq('school_id', schoolId).in('id', ids)
    if (error) throw error
   }
  }

  // Report the state as it now stands, so the page never shows a stale tick.
  const data = await load()
  const teacherName = new Map(data.staff.map(t => [t.id, t.name || '']))
  const sizes = new Map()
  for (const e of data.enrols) sizes.set(Number(e.class_id), (sizes.get(Number(e.class_id)) || 0) + 1)
  const live = data.classes.filter(c => c.is_homeroom).map(c => Number(c.id))
  const counts = homeroomCounts(data, live)

  const byGrade = new Map()
  for (const c of data.classes) {
   const key = c.grade_level ?? null
   if (!byGrade.has(key)) byGrade.set(key, [])
   byGrade.get(key).push({
    id: Number(c.id),
    name: c.class_name || '',
    code: c.class_code || '',
    teacher: teacherName.get(c.teacher_id) || 'No teacher',
    students: sizes.get(Number(c.id)) || 0,
    isHomeroom: !!c.is_homeroom,
   })
  }

  const withoutHomeroom = [...counts.entries()].filter(([, n]) => n === 0)
   .map(([id]) => data.students.find(s => s.id === id))
   .filter(Boolean)
   .map(s => ({ id: s.id, name: s.name || `Student ${s.id}`, grade: gradeLabel(s.grade_level) }))

  return res.json({
   grades: [...byGrade.entries()]
    .sort((a, b) => (a[0] ?? 99) - (b[0] ?? 99))
    .map(([grade, classes]) => ({
     grade: gradeLabel(grade),
     classes: classes.sort((a, b) => b.students - a.students || a.name.localeCompare(b.name)),
    })),
   summary: {
    students: data.students.length,
    covered: [...counts.values()].filter(n => n === 1).length,
    withoutHomeroom: withoutHomeroom.slice(0, 50),
    withoutHomeroomTotal: withoutHomeroom.length,
   },
   saved: req.method === 'POST',
  })
 } catch { return res.status(503).json({ error: 'Could not read your classes. Please try again.' }) }
}
