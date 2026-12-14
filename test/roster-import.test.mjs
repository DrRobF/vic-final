import test from 'node:test'
import assert from 'node:assert/strict'
import {
  validateRosterRows, placeRow, familyContactFor, normalizeGrade, gradeNumber,
  normalizeFamilyPhone, normalizeGuardianEmail, normalizeEnrollmentStatus,
  normalizeClassCodes, defaultClassName, schoolCodePrefix, randomSuffix, makeClassCode,
  CODE_ALPHABET,
} from '../lib/roster-import.js'
import { rosterVerdict, validSchoolId } from '../lib/roster-access.mjs'

const row = (over = {}) => ({
  'First Name': 'Ada', 'Last Name': 'Lovelace', 'Student ID': '1042',
  'Grade': '4', 'VIC Username': 'alovelace', 'Temporary Password': 'first-password',
  ...over,
})

test('Grades run Kindergarten to 12, matching the Lesson Designer', () => {
  assert.equal(normalizeGrade('Kindergarten'), 'K')
  assert.equal(normalizeGrade('0'), 'K')
  assert.equal(normalizeGrade('4th'), '4')
  assert.equal(normalizeGrade('Grade 11'), '11')
  assert.equal(normalizeGrade('12'), '12')
  assert.equal(normalizeGrade('13'), null)
  assert.equal(gradeNumber('K'), 0)
  assert.equal(gradeNumber('11'), 11)
  assert.equal(defaultClassName('K'), 'Kindergarten')
  assert.equal(defaultClassName('7'), 'Grade 7')
})

test('Family phones are stored E.164 or rejected with a reason, never as typed', () => {
  assert.equal(normalizeFamilyPhone('(772) 562-1963').phone, '+17725621963')
  assert.equal(normalizeFamilyPhone('1 772 562 1963').phone, '+17725621963')
  assert.equal(normalizeFamilyPhone('+447700900123').phone, '+447700900123')
  assert.equal(normalizeFamilyPhone('').phone, '')
  assert.match(normalizeFamilyPhone('555-1234').error, /10-digit/)
})

test('Guardian email, enrollment status and class codes are validated, and blank means no change', () => {
  assert.equal(normalizeGuardianEmail(' Parent@Example.COM ').email, 'parent@example.com')
  assert.match(normalizeGuardianEmail('not-an-email').error, /valid email/)
  assert.equal(normalizeEnrollmentStatus('').status, '')
  assert.equal(normalizeEnrollmentStatus('Withdrawn').status, 'withdrawn')
  assert.match(normalizeEnrollmentStatus('graduated').error, /enrolled, withdrawn, or test/)
  assert.deepEqual(normalizeClassCodes('g4m26 , G4E26;g4m26').codes, ['G4M26', 'G4E26'])
  assert.match(normalizeClassCodes('a b c').error, /letters, numbers, or hyphens/)
})

test('A valid row carries everything the downstream modules need', () => {
  const [parsed] = validateRosterRows([row({
    'Homeroom': ' Room  12 ', 'Family Phone': '7725621963', 'Family Contact Name': 'Jo Lovelace',
    'Relationship': 'Mother', 'Preferred Language': 'Spanish', 'Guardian Email': 'jo@example.com',
    'Enrollment Status': 'enrolled',
  })]).rows
  assert.equal(parsed.valid, true)
  assert.equal(parsed.name, 'Ada Lovelace')
  assert.equal(parsed.email, 'alovelace@students.askvic.ai')
  assert.equal(parsed.homeroom, 'Room 12')
  assert.equal(parsed.studentId, '1042')
  assert.equal(parsed.guardianEmail, 'jo@example.com')
  assert.equal(parsed.familyPhone, '+17725621963')
  assert.deepEqual(parsed.legacyClassCodes, ['G4M26', 'G4E26'])
})

test('Invalid rows name every problem and never stop the rest of the file', () => {
  const { rows } = validateRosterRows([
    row({ 'VIC Username': 'bad user@' }),
    row({ 'Grade': '14', 'VIC Username': 'second', 'Temporary Password': '' }),
    row({ 'VIC Username': 'alovelace' }),
    row({ 'VIC Username': 'alovelace' }),
  ])
  assert.equal(rows[0].valid, false)
  assert.equal(rows[1].errors.length, 2)
  assert.equal(rows[2].valid, true)
  assert.match(rows[3].errors.join(' '), /duplicated in this CSV/)
})

test('A roster is capped so one upload cannot become an unbounded job', () => {
  assert.match(validateRosterRows(new Array(1001).fill(row())).error, /at most 1,000/)
  assert.match(validateRosterRows('not an array').error, /must be an array/)
})

// --- Placement -------------------------------------------------------------

const classes = [
  { id: 11, class_name: 'Grade 4', class_code: 'SPA4AB', grade_level: 4 },
  { id: 12, class_name: '3/4', class_code: 'G4M26', grade_level: 4 },
  { id: 13, class_name: 'Room 12', class_code: 'SPA4CD', grade_level: 4 },
]
const only = (over) => validateRosterRows([row(over)]).rows[0]

test('Explicit class codes win, and a code from another school is reported not honoured', () => {
  const placed = placeRow(only({ 'Class Codes': 'G4M26,OTHERSCHOOL' }), classes)
  assert.deepEqual(placed.classIds, [12])
  assert.equal(placed.create, null)
  assert.match(placed.notices.join(' '), /Not a class at this school: OTHERSCHOOL/)
})

test('Homeroom places by name, and asks for the class when the school has not made it', () => {
  assert.deepEqual(placeRow(only({ 'Homeroom': 'Room 12' }), classes).classIds, [13])
  const fresh = placeRow(only({ 'Homeroom': 'Blue Room' }), classes)
  assert.deepEqual(fresh.classIds, [])
  assert.deepEqual(fresh.create, { name: 'Blue Room', grade: '4', homeroom: true })
})

test("Saint Peter's existing import keeps working: legacy grade codes still place a child", () => {
  const placed = placeRow(only({}), [{ id: 12, class_name: '3/4', class_code: 'G4M26', grade_level: 4 }])
  assert.deepEqual(placed.classIds, [12])
  assert.equal(placed.create, null)
})

test('A school with none of that still gets its children placed, not an error', () => {
  const empty = placeRow(only({}), [])
  assert.deepEqual(empty.create, { name: 'Grade 4', grade: '4', homeroom: true })
  const second = placeRow(only({}), [{ id: 11, class_name: 'Grade 4', class_code: 'SPA4AB', grade_level: 4 }])
  assert.deepEqual(second.classIds, [11])
  assert.equal(second.create, null)
})

// --- Family contacts -------------------------------------------------------

test('A family contact is written only when a phone was given, and never consents to be called', () => {
  assert.equal(familyContactFor(only({}), 'school-uuid', 7), null)
  const contact = familyContactFor(only({
    'Family Phone': '7725621963', 'Family Contact Name': 'Jo Lovelace', 'Relationship': 'Mother',
  }), 'school-uuid', 7)
  assert.equal(contact.phone, '+17725621963')
  assert.equal(contact.school_id, 'school-uuid')
  assert.equal(contact.student_id, 7)
  assert.equal(contact.relationship, 'Mother')
  assert.equal('voice_ok' in contact, false)
  assert.equal('sms_ok' in contact, false)
})

// --- Class codes -----------------------------------------------------------

test('Generated class codes carry the school and avoid characters a child misreads', () => {
  assert.equal(schoolCodePrefix("St Peter's Academy"), 'STP')
  assert.equal(schoolCodePrefix('A'), 'AXX')
  assert.equal(schoolCodePrefix(''), 'SCH')
  assert.equal(makeClassCode("St Peter's Academy", 'K', 'WXYZ'), 'STPKWXYZ')
  assert.equal(makeClassCode('Hope Charter', '7', 'ABCD'), 'HOP7ABCD')
  const suffix = randomSuffix(Uint8Array.from([0, 1, 2, 3]))
  assert.equal(suffix.length, 4)
  assert.equal([...suffix].every((character) => CODE_ALPHABET.includes(character)), true)
  assert.equal(/[O0I1]/.test(CODE_ALPHABET), false)
})

// --- Access ----------------------------------------------------------------

const leader = { user: { id: 'auth-1' }, profile: { id: 4, role: 'principal' }, membership: { role: 'principal' } }

test('A school leader with a membership may import, whatever their email address is', () => {
  assert.equal(rosterVerdict(leader).ok, true)
  assert.equal(rosterVerdict({ ...leader, profile: { id: 4, role: 'teacher' } }).ok, true)
  assert.equal(rosterVerdict({ ...leader, membership: { role: 'owner' } }).ok, true)
  assert.equal(rosterVerdict({ ...leader, membership: { role: 'admin' } }).ok, true)
})

test('No membership, a student account, or a removed account may not import', () => {
  assert.equal(rosterVerdict({ ...leader, membership: null }).status, 403)
  assert.equal(rosterVerdict({ ...leader, membership: { role: 'viewer' } }).status, 403)
  assert.equal(rosterVerdict({ ...leader, profile: { id: 4, role: 'student' } }).status, 403)
  assert.equal(rosterVerdict({ ...leader, profile: null }).status, 403)
  assert.equal(rosterVerdict({ ...leader, user: null }).status, 401)
  assert.equal(rosterVerdict({ ...leader, user: { id: 'auth-1', app_metadata: { account_disabled: true } } }).status, 403)
})

test('A school must be named by id, so a roster cannot land somewhere by guess', () => {
  assert.equal(validSchoolId('823743d7-467a-45ef-9473-4bcbd74f1d61'), true)
  assert.equal(validSchoolId('823743d7'), false)
  assert.equal(validSchoolId(''), false)
  assert.equal(validSchoolId(null), false)
})
