import test from 'node:test'
import assert from 'node:assert/strict'
import {
  GRADE_SUBJECTS, subjectLabel, mondayOf, isWeek, addWeeks,
  subjectsForClass, normalizeSubjects, gradeEntry, completion, slipping,
} from '../lib/weekly-grades.mjs'

test('A week has one key whatever day it is entered', () => {
  // Mon 7 Dec 2026 through Sun 13 Dec 2026 all belong to the week starting Monday 7 Dec.
  for (const day of ['2026-12-07', '2026-12-08', '2026-12-10', '2026-12-11', '2026-12-12']) {
    assert.equal(mondayOf(day), '2026-12-07', `${day} should belong to the week of 7 Dec`)
  }
  // Sunday belongs to the week that has just finished — what a teacher entering grades on
  // Sunday evening means by "this week".
  assert.equal(mondayOf('2026-12-13'), '2026-12-07')
  assert.equal(mondayOf('2026-12-14'), '2026-12-14')
  assert.equal(mondayOf('not a date'), '')
})

test('Only a Monday is a week key, and weeks step by seven days', () => {
  assert.equal(isWeek('2026-12-07'), true)
  assert.equal(isWeek('2026-12-08'), false)
  assert.equal(isWeek('2026-12-07T00:00:00Z'), false)
  assert.equal(isWeek(''), false)
  assert.equal(addWeeks('2026-12-07', 1), '2026-12-14')
  assert.equal(addWeeks('2026-12-07', -1), '2026-11-30')
  // Across a daylight-saving change, which is where naive date maths goes wrong.
  assert.equal(addWeeks('2026-10-26', 1), '2026-11-02')
})

test('A class with no subjects set is graded on every subject', () => {
  assert.deepEqual(subjectsForClass({ subjects: null }), GRADE_SUBJECTS)
  assert.deepEqual(subjectsForClass({}), GRADE_SUBJECTS)
  assert.deepEqual(subjectsForClass({ subjects: [] }), GRADE_SUBJECTS)
  // Saint Peter's split, which is configuration rather than two teachers' email addresses.
  assert.deepEqual(subjectsForClass({ subjects: ['science', 'math'] }), ['math', 'science'])
  assert.deepEqual(subjectsForClass({ subjects: ['ela', 'vocabulary', 'social_studies'] }), ['ela', 'vocabulary', 'social_studies'])
  assert.deepEqual(subjectsForClass({ subjects: ['math', 'astrophysics'] }), ['math'])
})

test('Setting subjects rejects nonsense and treats "all of them" as the default', () => {
  assert.deepEqual(normalizeSubjects(['math', 'science']).subjects, ['math', 'science'])
  assert.deepEqual(normalizeSubjects(['MATH', ' science ']).subjects, ['math', 'science'])
  assert.equal(normalizeSubjects([]).subjects, null)
  assert.equal(normalizeSubjects(GRADE_SUBJECTS).subjects, null)
  assert.equal(normalizeSubjects(null).subjects, null)
  assert.match(normalizeSubjects(['lunch']).error, /not a subject/)
  assert.match(normalizeSubjects('math').error, /as a list/)
})

test('A grade says a number or says why there is not one, never both and never neither', () => {
  assert.deepEqual(gradeEntry({ score: 87 }).row, { score: 87, not_graded: false, note: '' })
  assert.deepEqual(gradeEntry({ score: '92.5' }).row, { score: 92.5, not_graded: false, note: '' })
  assert.equal(gradeEntry({ score: 0 }).row.score, 0)
  assert.equal(gradeEntry({ notGraded: true }).row.not_graded, true)
  assert.equal(gradeEntry({ notGraded: true }).row.score, null)
  assert.match(gradeEntry({ score: 80, notGraded: true }).error, /not both/)
  assert.match(gradeEntry({ score: 101 }).error, /between 0 and 100/)
  assert.match(gradeEntry({ score: -1 }).error, /between 0 and 100/)
  assert.match(gradeEntry({ score: 'B+' }).error, /must be a number/)
})

test('An empty box clears the grade rather than storing a zero', () => {
  assert.equal(gradeEntry({ score: '' }).clear, true)
  assert.equal(gradeEntry({}).clear, true)
  assert.equal(gradeEntry({ score: null }).clear, true)
  // The distinction that matters: empty is "not entered", 0 is a score of zero.
  assert.equal(gradeEntry({ score: 0 }).clear, undefined)
})

test('A note rides along and is capped', () => {
  assert.equal(gradeEntry({ score: 70, note: 'retake Friday' }).row.note, 'retake Friday')
  assert.equal(gradeEntry({ score: 70, note: 'x'.repeat(500) }).row.note.length, 300)
})

const children = [{ id: 1, name: 'Ada L.' }, { id: 2, name: 'Grace H.' }]

test('Completion counts a not-graded week as done, because it is', () => {
  const subjects = ['math', 'ela']
  assert.deepEqual(completion(children, subjects, []), { done: 0, expected: 4, complete: false })
  assert.deepEqual(
    completion(children, subjects, [{ student_id: 1, subject: 'math', score: 90 }]),
    { done: 1, expected: 4, complete: false },
  )
  // A child absent all week is not a gap in the teacher's work.
  const all = [
    { student_id: 1, subject: 'math', score: 90 }, { student_id: 1, subject: 'ela', score: 80 },
    { student_id: 2, subject: 'math', score: null, not_graded: true }, { student_id: 2, subject: 'ela', score: 75 },
  ]
  assert.deepEqual(completion(children, subjects, all), { done: 4, expected: 4, complete: true })
})

test('A class with nobody in it is not reported as complete', () => {
  assert.equal(completion([], ['math'], []).complete, false)
})

test('The slipping list is lowest first and ignores not-graded weeks', () => {
  const rows = [
    { student_id: 1, subject: 'math', score: 55 },
    { student_id: 1, subject: 'ela', score: 91 },
    { student_id: 2, subject: 'math', score: 68 },
    { student_id: 2, subject: 'ela', score: null, not_graded: true },
  ]
  const list = slipping(children, rows)
  assert.equal(list.length, 2)
  assert.equal(list[0].name, 'Ada L.')
  assert.equal(list[0].lowest, 55)
  assert.deepEqual(list[0].subjects, ['math'])
  assert.deepEqual(list[1].subjects, ['math'])
  // Nobody is listed when everyone is above the line.
  assert.deepEqual(slipping(children, [{ student_id: 1, subject: 'math', score: 99 }]), [])
})

test('Subject labels are the words a teacher uses', () => {
  assert.equal(subjectLabel('social_studies'), 'Social Studies')
  assert.equal(subjectLabel('ela'), 'ELA')
  assert.equal(subjectLabel('unknown'), 'unknown')
  assert.equal(GRADE_SUBJECTS.length, 5)
})
