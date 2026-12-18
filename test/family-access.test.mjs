import test from 'node:test'
import assert from 'node:assert/strict'
import {
  normalizeEmail, visibleChildren, childSummary, guardianEntry, familyRows,
  unlinkedFromRoster, RELATIONSHIPS,
} from '../lib/family-access.mjs'

const confirmed = { email: 'Jo@Example.com', email_confirmed_at: '2026-12-01T00:00:00Z' }
const links = [
  { student_id: 1, email: 'jo@example.com', can_view: true },
  { student_id: 2, email: 'jo@example.com', can_view: true },
  { student_id: 3, email: 'other@example.com', can_view: true },
  { student_id: 4, email: 'jo@example.com', can_view: false },
]

// --- Who may see whom. This is the whole security model. --------------------

test('A confirmed guardian sees their own children and nobody else', () => {
  assert.deepEqual(visibleChildren({ authUser: confirmed, links }), [1, 2])
})

test('An unconfirmed address grants nothing, however many links point at it', () => {
  // Otherwise typing a neighbour's address into the roster would be enough to read their child.
  assert.deepEqual(visibleChildren({ authUser: { email: 'jo@example.com' }, links }), [])
  assert.deepEqual(visibleChildren({ authUser: { email: 'jo@example.com', email_confirmed_at: null }, links }), [])
})

test('Withdrawn access stops at once, and the record of the link survives', () => {
  assert.equal(visibleChildren({ authUser: confirmed, links }).includes(4), false)
})

test('Anyone who is not a guardian sees nothing, including staff', () => {
  assert.deepEqual(visibleChildren({ authUser: { email: 'teacher@school.org', email_confirmed_at: 'x' }, links }), [])
  assert.deepEqual(visibleChildren({ authUser: null, links }), [])
  assert.deepEqual(visibleChildren({}), [])
  assert.deepEqual(visibleChildren({ authUser: confirmed, links: [] }), [])
})

test('Addresses match case-insensitively but must be real addresses', () => {
  assert.equal(normalizeEmail('  Jo@Example.COM '), 'jo@example.com')
  assert.equal(normalizeEmail('nope'), '')
  assert.equal(normalizeEmail(''), '')
  assert.equal(normalizeEmail(`${'a'.repeat(250)}@b.com`), '')
})

// --- What a family is shown -------------------------------------------------

const child = { id: 1, name: 'Ada L.', grade_level: 4 }
const marks = [
  { day: '2026-12-07', status: 'absent', documentation_status: 'excused', note: 'mum called, flu', finalized_at: 'x' },
  { day: '2026-12-08', status: 'absent', documentation_status: 'pending', note: 'chase this one', finalized_at: 'x' },
  { day: '2026-12-09', status: 'tardy', documentation_status: 'pending', note: '', finalized_at: 'x' },
  { day: '2026-12-10', status: 'absent', documentation_status: 'pending', note: 'not yet finalised', finalized_at: null },
  { day: '2026-12-11', status: 'present', documentation_status: 'none', note: '', finalized_at: 'x' },
]

test('A family never sees a provisional mark', () => {
  const summary = childSummary({ child, marks })
  // The 10th is not finalised: a parent reading "absent" for a child on a late bus will ring the
  // office, and they will be right to.
  assert.equal(summary.recentDays.some((d) => d.day === '2026-12-10'), false)
  assert.equal(summary.attendance.absences, 2)
})

test('A family never sees a staff note', () => {
  const summary = childSummary({ child, marks })
  const serialised = JSON.stringify(summary)
  assert.equal(serialised.includes('mum called'), false)
  assert.equal(serialised.includes('chase this one'), false)
  for (const day of summary.recentDays) assert.equal('note' in day, false)
})

test('A family does see whether the school is still waiting on a note', () => {
  const summary = childSummary({ child, marks })
  assert.equal(summary.attendance.awaitingNote, 1)
  const eighth = summary.recentDays.find((d) => d.day === '2026-12-08')
  assert.equal(eighth.documentation, 'pending')
})

test('Present days are not listed; the list is what happened, newest first', () => {
  const summary = childSummary({ child, marks })
  assert.deepEqual(summary.recentDays.map((d) => d.day), ['2026-12-09', '2026-12-08', '2026-12-07'])
})

test('Unexcused is withheld when the school does not actually know it', () => {
  const known = childSummary({ child, marks })
  assert.equal(known.attendance.unexcused, 0)
  const imported = childSummary({
    child, marks,
    baseline: { prior_absences: 11, prior_unexcused: 0, coverage_through: '2026-12-01', classification_known: false },
  })
  assert.equal(imported.attendance.unexcused, null, 'null means not known, not zero')
  assert.equal(imported.attendance.absences, 13)
  assert.equal(imported.attendance.carriedIn, 11)
})

test('No threshold band or watch flag reaches a family', () => {
  const summary = childSummary({ child, marks })
  const serialised = JSON.stringify(summary)
  // A family should hear concern from a person, not discover it on a dashboard.
  assert.equal(/threshold|watch|slipping|chronic/i.test(serialised), false)
})

test('Grades come back newest week first, and a not-graded week says so', () => {
  const summary = childSummary({
    child, marks: [],
    grades: [
      { week_of: '2026-12-07', subject: 'math', score: '88.00', not_graded: false },
      { week_of: '2026-12-14', subject: 'math', score: null, not_graded: true },
    ],
  })
  assert.equal(summary.grades[0].week, '2026-12-14')
  assert.equal(summary.grades[0].notGraded, true)
  assert.equal(summary.grades[0].score, null)
  assert.equal(summary.grades[1].score, 88)
})

// --- The admin side ---------------------------------------------------------

test('A guardian needs a real address; name and relationship are optional', () => {
  assert.deepEqual(guardianEntry({ email: ' Jo@Example.com ', name: ' Jo Lovelace ', relationship: 'Mother' }).row,
    { email: 'jo@example.com', name: 'Jo Lovelace', relationship: 'Mother' })
  assert.equal(guardianEntry({ email: 'jo@example.com' }).row.relationship, '')
  assert.match(guardianEntry({ email: 'jo' }).error, /valid email/)
  assert.match(guardianEntry({ email: 'jo@example.com', relationship: 'Landlord' }).error, /not a relationship/)
  assert.equal(RELATIONSHIPS.includes('Foster parent'), true)
})

const students = [
  { id: 1, name: 'Ada L.', studentId: '1042', rosterEmail: 'jo@example.com' },
  { id: 2, name: 'Grace H.', studentId: '1043', rosterEmail: '' },
]

test('The admin list is one row per child with the grown-ups attached', () => {
  const rows = familyRows(students, [
    { student_id: 1, email: 'jo@example.com', name: 'Jo', relationship: 'Mother', can_view: true, linked_at: 'x' },
    { student_id: 1, email: 'ann@example.com', name: '', relationship: '', can_view: false, linked_at: null },
  ])
  assert.equal(rows.length, 2)
  assert.deepEqual(rows[0].guardians.map((g) => g.email), ['ann@example.com', 'jo@example.com'])
  assert.equal(rows[0].guardians[1].linked, true)
  assert.equal(rows[0].guardians[0].canView, false)
  assert.deepEqual(rows[1].guardians, [])
})

test('A school that filled the roster column is not asked to do the work twice', () => {
  const none = unlinkedFromRoster(students, [])
  assert.deepEqual(none, [{ studentId: 1, name: 'Ada L.', email: 'jo@example.com' }])
  const already = unlinkedFromRoster(students, [{ student_id: 1, email: 'JO@example.com', can_view: true }])
  assert.deepEqual(already, [], 'matching is case-insensitive')
})
