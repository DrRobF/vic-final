import test from 'node:test'
import assert from 'node:assert/strict'
import {
  MARKS, DOCUMENTATION, isMark, isDay, isSchoolDay, markEntry, countsFor,
  thresholdFor, thresholdLabel, classProgress, watchList, pendingDocumentation,
} from '../lib/student-attendance-rules.mjs'

// 2026-12-14 is a Monday, 2026-12-19 a Saturday, 2026-12-20 a Sunday.
const mark = (day, over = {}) => ({ day, status: 'absent', documentation_status: 'unexcused', finalized_at: '2026-12-14T20:00:00Z', ...over })

test('A snow day is not three hundred absences', () => {
  assert.equal(isSchoolDay('2026-12-14'), true)
  assert.equal(isSchoolDay('2026-12-19'), false, 'Saturday')
  assert.equal(isSchoolDay('2026-12-20'), false, 'Sunday')
  assert.equal(isSchoolDay('2026-12-14', ['2026-12-14']), false, 'closure')
  assert.equal(isSchoolDay('not a day'), false)
})

test('An absence defaults to waiting on a note, so the pending list fills itself', () => {
  const absent = markEntry({ mark: 'absent' }).row
  assert.equal(absent.documentation_status, 'pending')
  const present = markEntry({ mark: 'present' }).row
  assert.equal(present.documentation_status, 'none')
  assert.equal(markEntry({ mark: 'tardy' }).row.documentation_status, 'pending')
})

test('What happened and whether it was excused are different facts', () => {
  const classified = markEntry({
    mark: 'absent', documentationStatus: 'excused', documentationMethod: 'medical',
    documentationReceivedOn: '2026-12-17', note: 'doctor note in office',
  }).row
  assert.equal(classified.status, 'absent')
  assert.equal(classified.documentation_status, 'excused')
  assert.equal(classified.documentation_method, 'medical')
  assert.equal(classified.documentation_received_on, '2026-12-17')
  // 'excused' is no longer a mark, because it never was one.
  assert.equal(isMark('excused'), false)
  assert.equal(isMark('absent'), true)
})

test('A present child cannot carry a note, and an absence cannot carry none', () => {
  assert.match(markEntry({ mark: 'present', documentationStatus: 'excused' }).error, /Only an absence/)
  assert.match(markEntry({ mark: 'absent', documentationStatus: 'none' }).error, /needs a documentation status/)
  assert.match(markEntry({ mark: 'absent', documentationMethod: 'pigeon' }).error, /a note can arrive/)
  assert.match(markEntry({ mark: 'absent', documentationReceivedOn: 'soon' }).error, /date a note could have arrived/)
  assert.match(markEntry({ mark: 'teleported' }).error, /not a mark/)
})

test('An empty mark clears the day rather than meaning present', () => {
  assert.equal(markEntry({ mark: '' }).clear, true)
  assert.equal(markEntry({}).clear, true)
  assert.equal(markEntry({ mark: 'present' }).clear, undefined)
})

// --- Counting -------------------------------------------------------------

test('A provisional mark does not count toward a threshold', () => {
  const marks = [
    mark('2026-12-07'),
    mark('2026-12-08', { finalized_at: null }),
    mark('2026-12-09'),
  ]
  const counts = countsFor({ marks })
  assert.equal(counts.total, 2, 'the unfinalised day is not counted')
  assert.equal(counts.monitoringAbsences, 2)
})

test('Imported history is counted once, not twice', () => {
  const baseline = { prior_absences: 9, prior_unexcused: 4, coverage_through: '2026-12-08', classification_known: true }
  const marks = [
    mark('2026-12-07'), // inside the imported period — already in prior_absences
    mark('2026-12-08'), // the coverage day itself — also already counted
    mark('2026-12-09'), // after it — genuinely new
  ]
  const counts = countsFor({ marks, baseline })
  assert.equal(counts.total, 10, '9 imported + 1 new, not 12')
  assert.equal(counts.unexcused, 5)
  assert.equal(counts.priorAbsences, 9)
  assert.equal(counts.coverageThrough, '2026-12-08')
})

test('A school that imported a bare total is shown as not knowing the split', () => {
  const baseline = { prior_absences: 17, prior_unexcused: 0, coverage_through: '2027-01-05', classification_known: false }
  assert.equal(countsFor({ marks: [], baseline }).classificationKnown, false)
  assert.equal(countsFor({ marks: [] }).classificationKnown, true, 'no baseline means nothing is unknown')
})

test('The monitoring window moves the line without erasing the year total', () => {
  const marks = ['2026-09-10', '2026-10-01', '2026-11-05', '2026-12-09'].map((day) => mark(day))
  const whole = countsFor({ marks })
  assert.equal(whole.total, 4)
  assert.equal(whole.monitoringAbsences, 4)

  const since = countsFor({ marks, monitoringStart: '2026-11-01' })
  assert.equal(since.total, 4, 'the year total does not change')
  assert.equal(since.monitoringAbsences, 2, 'the window does')
})

test('Pending, unexcused and tardies are counted apart', () => {
  const marks = [
    mark('2026-12-07', { documentation_status: 'unexcused' }),
    mark('2026-12-08', { documentation_status: 'pending' }),
    mark('2026-12-09', { documentation_status: 'excused' }),
    mark('2026-12-10', { status: 'tardy', documentation_status: 'pending' }),
  ]
  const counts = countsFor({ marks })
  assert.equal(counts.total, 3, 'a tardy is not an absence')
  assert.equal(counts.unexcused, 1)
  assert.equal(counts.pending, 1)
  assert.equal(counts.tardies, 1)
})

// --- Thresholds -----------------------------------------------------------

test('A child on eleven absences is a 10, not a 3', () => {
  assert.equal(thresholdFor(0), 0)
  assert.equal(thresholdFor(2), 0)
  assert.equal(thresholdFor(3), 3)
  assert.equal(thresholdFor(4), 3)
  assert.equal(thresholdFor(5), 5)
  assert.equal(thresholdFor(9), 5)
  assert.equal(thresholdFor(10), 10)
  assert.equal(thresholdFor(11), 10)
  assert.equal(thresholdLabel(5), '5 or more absences')
  assert.equal(thresholdLabel(0), '')
})

// --- Where a room is up to ------------------------------------------------

const kids = [{ id: 1, name: 'Ada L.' }, { id: 2, name: 'Grace H.' }, { id: 3, name: 'Alan T.' }]

test('A room that was submitted and then gained a child is not quietly done', () => {
  const day = { submitted_at: '2026-12-14T09:10:00Z' }
  const progress = classProgress({ children: kids, marked: new Set([1, 2]), day })
  assert.equal(progress.complete, false)
  assert.equal(progress.taken, 2)
  assert.equal(progress.expected, 3)
})

test('Not started, in progress, submitted, finalised', () => {
  assert.equal(classProgress({ children: kids, marked: new Set() }).state, 'not_started')
  assert.equal(classProgress({ children: kids, marked: new Set([1]) }).state, 'in_progress')
  assert.equal(classProgress({ children: kids, marked: new Set([1, 2, 3]), day: { submitted_at: 'x' } }).state, 'submitted')
  assert.equal(classProgress({ children: kids, marked: new Set([1, 2, 3]), day: { submitted_at: 'x', finalized_at: 'y' } }).state, 'finalized')
  assert.equal(classProgress({ children: [], marked: new Set() }).complete, false, 'an empty room is not complete')
})

// --- The two lists the office works from ----------------------------------

test('The watch list is worst first', () => {
  const children = [
    { id: 1, name: 'Ada L.', counts: { monitoringAbsences: 4 } },
    { id: 2, name: 'Grace H.', counts: { monitoringAbsences: 12 } },
    { id: 3, name: 'Alan T.', counts: { monitoringAbsences: 1 } },
  ]
  const list = watchList(children)
  assert.deepEqual(list.map((c) => c.name), ['Grace H.', 'Ada L.'])
  assert.equal(watchList(children, 10).length, 1)
})

test('Notes still owed come oldest first, because those are the ones going stale', () => {
  const marks = [
    { student_id: 1, day: '2026-12-09', status: 'absent', documentation_status: 'pending', finalized_at: 'x' },
    { student_id: 2, day: '2026-12-02', status: 'absent', documentation_status: 'pending', finalized_at: 'x' },
    { student_id: 3, day: '2026-12-01', status: 'absent', documentation_status: 'excused', finalized_at: 'x' },
    { student_id: 1, day: '2026-11-30', status: 'absent', documentation_status: 'pending', finalized_at: null },
  ]
  const owed = pendingDocumentation(marks, kids)
  assert.deepEqual(owed.map((row) => row.day), ['2026-12-02', '2026-12-09'])
  assert.equal(owed[0].name, 'Grace H.')
})

test('The vocabulary is the one a school already uses', () => {
  assert.equal(MARKS.early_out, 'Left early')
  assert.equal(DOCUMENTATION.pending, 'Waiting on a note')
  assert.equal(isDay('2026-12-14'), true)
  assert.equal(isDay('14/12/2026'), false)
})
