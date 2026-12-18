import test from 'node:test'
import assert from 'node:assert/strict'
import {
  validateClosure, validateMonitoring, parseBaselines, baselineRowsFor, BASELINE_COLUMNS,
} from '../lib/attendance-setup.mjs'

const TODAY = '2026-12-18'

const roster = [
  { id: 1, name: 'Ada L.', studentId: '1042', username: 'alovelace' },
  { id: 2, name: 'Grace H.', studentId: '1043', username: 'ghopper' },
  { id: 3, name: 'Alan T.', studentId: '', username: 'aturing' },
]

const row = (over = {}) => ({
  'Student ID': '1042', 'Prior Absences': '9', 'Prior Unexcused': '4',
  'Absences Through': '2026-12-05', ...over,
})

test('A closure needs a date, and its reason is optional', () => {
  assert.deepEqual(validateClosure({ day: '2026-12-24', reason: ' Winter break ' }).row, { day: '2026-12-24', reason: 'Winter break' })
  assert.equal(validateClosure({ day: '2026-12-24' }).row.reason, '')
  assert.match(validateClosure({ day: 'christmas' }).error, /Choose a date/)
  assert.match(validateClosure({}).error, /Choose a date/)
})

test('A counting period cannot start in the future', () => {
  assert.equal(validateMonitoring({ startsOn: '2026-08-12', label: 'Semester 1', today: TODAY }).row.starts_on, '2026-08-12')
  // Otherwise every child sits at zero absences until it arrives, which reads as "nothing is
  // wrong" at exactly the wrong moment.
  assert.match(validateMonitoring({ startsOn: '2027-02-01', today: TODAY }).error, /cannot start in the future/)
  assert.match(validateMonitoring({ startsOn: 'soon', today: TODAY }).error, /Choose the date/)
})

// --- Baselines ------------------------------------------------------------

test('A matched row carries the history across', () => {
  const { rows, summary } = parseBaselines({ rows: [row()], roster, today: TODAY })
  assert.equal(rows[0].valid, true)
  assert.equal(rows[0].studentId, 1)
  assert.equal(rows[0].name, 'Ada L.')
  assert.equal(rows[0].priorAbsences, 9)
  assert.equal(rows[0].priorUnexcused, 4)
  assert.equal(rows[0].classificationKnown, true)
  assert.equal(rows[0].coverageThrough, '2026-12-05')
  assert.equal(summary.ready, 1)
})

test('Children match on student ID or VIC username, never on name', () => {
  const byUsername = parseBaselines({ rows: [row({ 'Student ID': 'aturing' })], roster, today: TODAY })
  assert.equal(byUsername.rows[0].studentId, 3)
  // Two children called Jayden Williams is not a rare event, and attaching the wrong absence
  // history to a child is worse than attaching none.
  const byName = parseBaselines({ rows: [row({ 'Student ID': 'Ada L.' })], roster, today: TODAY })
  assert.equal(byName.rows[0].valid, false)
  assert.match(byName.rows[0].errors.join(' '), /No child at this school matches/)
})

test('A blank unexcused column means the split is not known, not nought', () => {
  const { rows, summary } = parseBaselines({ rows: [row({ 'Prior Unexcused': '' })], roster, today: TODAY })
  assert.equal(rows[0].valid, true)
  assert.equal(rows[0].priorAbsences, 9)
  assert.equal(rows[0].classificationKnown, false, 'recording 0 unexcused would be a claim the school never made')
  assert.equal(summary.splitUnknown, 1)
})

test('Impossible and malformed numbers are refused with a reason', () => {
  const bad = parseBaselines({
    rows: [
      row({ 'Prior Unexcused': '12' }),
      row({ 'Student ID': '1043', 'Prior Absences': 'lots' }),
      row({ 'Student ID': '1043', 'Prior Absences': '' }),
    ],
    roster, today: TODAY,
  })
  assert.match(bad.rows[0].errors.join(' '), /more unexcused absences than absences/)
  assert.match(bad.rows[1].errors.join(' '), /Prior Absences must be a whole number/)
  assert.match(bad.rows[2].errors.join(' '), /Prior Absences must be a whole number/)
})

test('The coverage date is required and cannot be in the future', () => {
  const missing = parseBaselines({ rows: [row({ 'Absences Through': '' })], roster, today: TODAY })
  assert.match(missing.rows[0].errors.join(' '), /last date this total covers/)
  const ahead = parseBaselines({ rows: [row({ 'Absences Through': '2027-06-01' })], roster, today: TODAY })
  assert.match(ahead.rows[0].errors.join(' '), /cannot be in the future/)
})

test('A child listed twice is caught rather than silently overwritten', () => {
  const { rows } = parseBaselines({ rows: [row(), row()], roster, today: TODAY })
  assert.equal(rows[0].valid, true)
  assert.equal(rows[1].valid, false)
  assert.match(rows[1].errors.join(' '), /more than once/)
})

test('Nothing is silently dropped: every unmatched row is reported', () => {
  const { rows, summary } = parseBaselines({
    rows: [row(), row({ 'Student ID': '9999' }), row({ 'Student ID': '' })],
    roster, today: TODAY,
  })
  assert.equal(summary.total, 3)
  assert.equal(summary.ready, 1)
  assert.equal(summary.skipped, 2)
  assert.match(rows[1].errors.join(' '), /9999/)
  assert.match(rows[2].errors.join(' '), /Give a Student ID or VIC Username/)
})

test('An import is bounded', () => {
  assert.match(parseBaselines({ rows: new Array(2001).fill(row()), roster, today: TODAY }).error, /more rows than one import/)
  assert.match(parseBaselines({ rows: 'nope', roster }).error, /list of rows/)
})

test('Only valid rows become writes, and they carry the honest flag', () => {
  const { rows } = parseBaselines({
    rows: [row(), row({ 'Student ID': '1043', 'Prior Unexcused': '' }), row({ 'Student ID': 'ghost' })],
    roster, today: TODAY,
  })
  const writes = baselineRowsFor(rows, 'school-uuid', 'PowerSchool export')
  assert.equal(writes.length, 2)
  assert.equal(writes[0].school_id, 'school-uuid')
  assert.equal(writes[0].classification_known, true)
  assert.equal(writes[1].classification_known, false)
  assert.equal(writes[1].source, 'PowerSchool export')
})

test('The columns are the ones a school can get out of its old system', () => {
  assert.deepEqual(BASELINE_COLUMNS, ['Student ID', 'Prior Absences', 'Prior Unexcused', 'Absences Through'])
})
