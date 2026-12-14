import test from 'node:test'
import assert from 'node:assert/strict'
import {
  resolveSchoolId, classesAtSchool, enrolledStudentIds, mergeStudents, studentIsAtSchool,
} from '../lib/school-scope.mjs'

const ALPHA = '823743d7-467a-45ef-9473-4bcbd74f1d61'
const BETA = '11111111-2222-3333-4444-555555555555'

test("A leader's school comes from their membership", () => {
  assert.equal(resolveSchoolId({ membership: { school_id: ALPHA }, classes: [] }), ALPHA)
  // The membership wins even when their own classes sit elsewhere.
  assert.equal(resolveSchoolId({ membership: { school_id: ALPHA }, classes: [{ school_id: BETA }] }), ALPHA)
})

test("A teacher's school comes from the classes they teach, never from counting schools", () => {
  assert.equal(resolveSchoolId({ membership: null, classes: [{ school_id: BETA }] }), BETA)
  assert.equal(resolveSchoolId({ membership: null, classes: [{ school_id: null }, { school_id: BETA }] }), BETA)
})

test('A teacher whose classes belong to nowhere gets nothing, not whichever school exists', () => {
  assert.equal(resolveSchoolId({ membership: null, classes: [] }), '')
  assert.equal(resolveSchoolId({ membership: null, classes: [{ school_id: null }] }), '')
  assert.equal(resolveSchoolId({}), '')
  assert.equal(resolveSchoolId(), '')
})

test('Classes are filtered to one school, and unplaced classes belong to nobody', () => {
  const classes = [
    { id: 1, school_id: ALPHA }, { id: 2, school_id: BETA },
    { id: 3, school_id: ALPHA }, { id: 4, school_id: null },
  ]
  assert.deepEqual(classesAtSchool(classes, ALPHA).map((c) => c.id), [1, 3])
  assert.deepEqual(classesAtSchool(classes, BETA).map((c) => c.id), [2])
  // A class nobody has placed is not silently handed to whoever asks first.
  assert.deepEqual(classesAtSchool(classes, ''), [])
})

test('Enrolled children are read only from the classes named', () => {
  const enrolments = [
    { student_id: 10, class_id: 1 }, { student_id: 11, class_id: 1 },
    { student_id: 10, class_id: 3 }, { student_id: 99, class_id: 2 },
  ]
  const ids = enrolledStudentIds(enrolments, [1, 3])
  assert.deepEqual(ids.sort((a, b) => a - b), [10, 11])
  assert.equal(ids.includes(99), false)
  assert.deepEqual(enrolledStudentIds(enrolments, []), [])
  assert.deepEqual(enrolledStudentIds([], [1]), [])
})

test('A school’s children include those with no class yet, counted once', () => {
  const placed = [{ id: 2, name: 'Grace H.' }, { id: 1, name: 'Ada L.' }]
  const unplaced = [{ id: 3, name: 'Alan T.' }, { id: 1, name: 'Ada L.' }]
  const merged = mergeStudents(placed, unplaced)
  assert.deepEqual(merged.map((s) => s.id), [1, 3, 2])
  assert.equal(merged.length, 3)
  assert.deepEqual(mergeStudents(), [])
  assert.deepEqual(mergeStudents(null, undefined), [])
})

test('A child is at a school by roster or by enrolment, and otherwise is not', () => {
  assert.equal(studentIsAtSchool({ id: 5, school_id: ALPHA }, ALPHA, []), true)
  assert.equal(studentIsAtSchool({ id: 5, school_id: null }, ALPHA, [5]), true)
  // The case this check exists for: another school's child, named by id.
  assert.equal(studentIsAtSchool({ id: 5, school_id: BETA }, ALPHA, []), false)
  assert.equal(studentIsAtSchool({ id: 5, school_id: null }, ALPHA, [6, 7]), false)
  assert.equal(studentIsAtSchool(null, ALPHA, [5]), false)
  assert.equal(studentIsAtSchool({ id: 5, school_id: ALPHA }, '', [5]), false)
})
