// The weekly gradebook: the rules, with no database and no network in sight.
//
// What this is for. A principal at a small school does not want a full gradebook with assignments,
// categories and weightings -- they want the one number a week that shows which children are
// slipping, early enough to do something. Saint Peter's already runs exactly this on its own
// website, and it is the single most-used thing on that staff portal.
//
// What it deliberately is not. There are no averages, no letter grades and no trend lines here.
// A percent can become a letter later; a letter can never become a percent again.

export const GRADE_SUBJECTS = ['math', 'ela', 'vocabulary', 'science', 'social_studies']

export const SUBJECT_LABELS = {
  math: 'Math',
  ela: 'ELA',
  vocabulary: 'Vocabulary',
  science: 'Science',
  social_studies: 'Social Studies',
}

export function subjectLabel(subject) {
  return SUBJECT_LABELS[subject] || subject
}

/** A week has one key whatever day it is entered: the Monday it starts on. */
export function mondayOf(isoDate) {
  const parsed = Date.parse(`${isoDate}T12:00:00Z`)
  if (Number.isNaN(parsed)) return ''
  const date = new Date(parsed)
  // getUTCDay: 0 is Sunday. Sunday belongs to the week that has just finished, which is what a
  // teacher entering grades on Sunday evening means by "this week".
  const shift = (date.getUTCDay() + 6) % 7
  date.setUTCDate(date.getUTCDate() - shift)
  return date.toISOString().slice(0, 10)
}

export function isWeek(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && mondayOf(value) === value
}

export function addWeeks(week, count) {
  const date = new Date(`${week}T12:00:00Z`)
  date.setUTCDate(date.getUTCDate() + count * 7)
  return date.toISOString().slice(0, 10)
}

/**
 * What this class is graded on.
 *
 * NULL on the class means every subject -- the common case, one teacher with one class of children
 * they teach all day. A school only fills it in where it departs from that, which is why this is a
 * property of the class and not a list of teachers' email addresses.
 */
export function subjectsForClass(classRow) {
  const chosen = Array.isArray(classRow?.subjects) ? classRow.subjects.filter((s) => GRADE_SUBJECTS.includes(s)) : []
  return chosen.length ? GRADE_SUBJECTS.filter((s) => chosen.includes(s)) : [...GRADE_SUBJECTS]
}

export function normalizeSubjects(input) {
  if (input === null || input === undefined) return { subjects: null, error: '' }
  if (!Array.isArray(input)) return { subjects: null, error: 'Send the subjects as a list.' }
  const chosen = [...new Set(input.map((s) => String(s || '').trim().toLowerCase()))]
  if (chosen.some((s) => !GRADE_SUBJECTS.includes(s))) {
    return { subjects: null, error: 'That is not a subject this gradebook uses.' }
  }
  // An empty list is how a screen says "back to the default", not a class graded on nothing.
  if (!chosen.length) return { subjects: null, error: '' }
  if (chosen.length === GRADE_SUBJECTS.length) return { subjects: null, error: '' }
  return { subjects: GRADE_SUBJECTS.filter((s) => chosen.includes(s)), error: '' }
}

/**
 * One child, one subject, one week.
 *
 * A row says a number or says why there is not one. Never both, never neither -- the table's own
 * check constraint enforces that, and this gives the teacher the reason instead of a 500.
 *
 * Returns { clear: true } when the teacher emptied the box, which is a real thing they need: a
 * score typed against the wrong child must be removable, not merely correctable to another wrong
 * number.
 */
export function gradeEntry({ score, notGraded, note } = {}) {
  const cleanNote = String(note || '').slice(0, 300)
  const blank = score === '' || score === null || score === undefined

  if (notGraded) {
    if (!blank) return { error: 'A week is either scored or marked not graded, not both.' }
    return { row: { score: null, not_graded: true, note: cleanNote } }
  }
  if (blank) return { clear: true }

  const value = typeof score === 'number' ? score : Number(String(score).trim())
  if (!Number.isFinite(value)) return { error: 'A score must be a number between 0 and 100.' }
  if (value < 0 || value > 100) return { error: 'A score must be between 0 and 100.' }
  // Two decimal places, matching numeric(5,2) on the column. Rounding here rather than letting
  // Postgres do it means the teacher sees what was stored.
  return { row: { score: Math.round(value * 100) / 100, not_graded: false, note: cleanNote } }
}

/**
 * How much of this week is in.
 *
 * Counts a child-and-subject as done when it has a score OR an explicit not-graded. That second
 * part matters: a child absent all week is not a gap in the teacher's work, and a completion
 * number that treats it as one quietly tells a principal to go and chase somebody who has
 * already done the right thing.
 */
export function completion(children, subjects, saved) {
  const done = new Set(saved.map((row) => `${row.student_id}|${row.subject}`))
  const expected = children.length * subjects.length
  let entered = 0
  for (const child of children) {
    for (const subject of subjects) if (done.has(`${child.id}|${subject}`)) entered += 1
  }
  return { done: entered, expected, complete: expected > 0 && entered === expected }
}

/** Children whose latest scores are low enough that somebody should look. */
export function slipping(children, saved, threshold = 70) {
  const byChild = new Map()
  for (const row of saved) {
    if (row.score === null || row.score === undefined) continue
    if (!byChild.has(row.student_id)) byChild.set(row.student_id, [])
    byChild.get(row.student_id).push(row)
  }
  return children
    .map((child) => {
      const rows = byChild.get(child.id) || []
      const low = rows.filter((row) => Number(row.score) < threshold)
      return { id: child.id, name: child.name, subjects: low.map((row) => row.subject), lowest: low.length ? Math.min(...low.map((row) => Number(row.score))) : null }
    })
    .filter((child) => child.subjects.length)
    .sort((a, b) => a.lowest - b.lowest || a.name.localeCompare(b.name))
}
