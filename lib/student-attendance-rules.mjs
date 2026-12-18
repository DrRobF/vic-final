// Attendance arithmetic, with no database in it.
//
// Ported from the model running on Saint Peter's website, which has been through a real school
// year. The counting rules below look fussy written out; every one of them is a way a simpler
// version gets a child's number wrong, and a wrong number here means either chasing a family who
// did nothing or missing one who needs help.

export const MARKS = {
  present: 'Present',
  absent: 'Absent',
  tardy: 'Tardy',
  early_out: 'Left early',
  remote: 'Remote',
}

export const DOCUMENTATION = {
  none: 'No note needed',
  pending: 'Waiting on a note',
  excused: 'Excused',
  unexcused: 'Unexcused',
}

export const DOCUMENTATION_METHODS = {
  '': 'Not recorded',
  note: 'Written note',
  call: 'Phone call',
  email: 'Email',
  portal: 'Family portal',
  medical: 'Medical',
  other: 'Other',
}

// Marks that can carry documentation. A present child with a doctor's note is just present.
export const ABSENCE_MARKS = ['absent', 'tardy', 'early_out']

export const THRESHOLDS = [10, 5, 3]

export function isMark(value) {
  return Object.prototype.hasOwnProperty.call(MARKS, value)
}

export function isDay(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T12:00:00Z`))
}

export function weekdayOf(day) {
  return new Date(`${day}T12:00:00Z`).getUTCDay()
}

/**
 * Is this a day the school expected children?
 *
 * Weekends come from the calendar. Everything else -- holidays, teacher days, a hurricane -- is
 * the school's own list, because no two school calendars agree and hardcoding one is how a
 * product becomes "built for that one school in Florida".
 */
export function isSchoolDay(day, closures = []) {
  if (!isDay(day)) return false
  const weekday = weekdayOf(day)
  if (weekday === 0 || weekday === 6) return false
  return !closures.includes(day)
}

/**
 * One child's mark for one day, validated.
 *
 * Returns { row } to save, { clear: true } when the teacher emptied it, or { error }.
 * An empty mark means "not taken", which is different from present and must stay removable: a
 * mark put against the wrong child has to be erasable, not merely changeable to another wrong one.
 */
export function markEntry({ mark, documentationStatus, documentationMethod, documentationReceivedOn, note } = {}) {
  if (mark === '' || mark === null || mark === undefined) return { clear: true }
  if (!isMark(mark)) return { error: 'That is not a mark this register uses.' }

  const cleanNote = String(note || '').slice(0, 300)
  const method = String(documentationMethod || '')
  if (!Object.prototype.hasOwnProperty.call(DOCUMENTATION_METHODS, method)) {
    return { error: 'That is not a way a note can arrive.' }
  }

  let status = String(documentationStatus || '')
  if (!status) {
    // An absence starts out waiting on a note; anything else needs none. This is the default that
    // makes the pending list fill itself rather than relying on somebody remembering to set it.
    status = ABSENCE_MARKS.includes(mark) ? 'pending' : 'none'
  }
  if (!Object.prototype.hasOwnProperty.call(DOCUMENTATION, status)) {
    return { error: 'That is not a documentation status.' }
  }
  if (status !== 'none' && !ABSENCE_MARKS.includes(mark)) {
    return { error: 'Only an absence, a tardy or an early leave can carry a note.' }
  }
  if (status === 'none' && ABSENCE_MARKS.includes(mark)) {
    return { error: 'An absence needs a documentation status, even if that status is pending.' }
  }

  const received = documentationReceivedOn || null
  if (received && !isDay(received)) return { error: 'That is not a date a note could have arrived on.' }

  return {
    row: {
      status: mark,
      documentation_status: status,
      documentation_method: method,
      documentation_received_on: received,
      note: cleanNote,
    },
  }
}

/**
 * What counts toward a child's totals.
 *
 * Two filters, both load-bearing:
 *
 *   finalised only -- a register half-taken at 9:05 is not the day's record, and a threshold that
 *   fires off a provisional mark sends a letter about an absence that turns out to be a late bus.
 *
 *   after the baseline -- a child whose history was imported through 5 January has those absences
 *   counted once, in prior_absences. Counting imported marks as well would double them.
 */
export function countsFor({ marks = [], baseline = null, monitoringStart = '' } = {}) {
  const after = (mark) => !baseline?.coverage_through || mark.day > baseline.coverage_through
  const final = (mark) => !!mark.finalized_at
  const counted = marks.filter((mark) => final(mark) && after(mark))
  const absences = counted.filter((mark) => mark.status === 'absent')

  const priorAbsences = Number(baseline?.prior_absences || 0)
  const priorUnexcused = Number(baseline?.prior_unexcused || 0)

  const inWindow = (mark) => !monitoringStart || mark.day >= monitoringStart
  const windowAbsences = absences.filter(inWindow)

  return {
    total: priorAbsences + absences.length,
    unexcused: priorUnexcused + absences.filter((mark) => mark.documentation_status === 'unexcused').length,
    pending: absences.filter((mark) => mark.documentation_status === 'pending').length,
    tardies: counted.filter((mark) => mark.status === 'tardy').length,
    monitoringAbsences: windowAbsences.length,
    monitoringUnexcused: windowAbsences.filter((mark) => mark.documentation_status === 'unexcused').length,
    priorAbsences,
    priorUnexcused,
    // A school that imported a total with no excused/unexcused split should be shown as not
    // knowing, rather than shown a number that implies it does.
    classificationKnown: baseline ? baseline.classification_known !== false : true,
    coverageThrough: baseline?.coverage_through || null,
  }
}

/**
 * The band a child is in, counted from the monitoring start.
 *
 * Returns 0, 3, 5 or 10 -- the highest line they have crossed, not the nearest one. A child on
 * eleven absences is a 10, not a 3.
 */
export function thresholdFor(monitoringAbsences) {
  const count = Number(monitoringAbsences || 0)
  return THRESHOLDS.find((line) => count >= line) || 0
}

export function thresholdLabel(threshold) {
  if (!threshold) return ''
  return `${threshold} or more absences`
}

/**
 * Where a room is up to today: not taken, submitted by the teacher, or finalised by the office.
 *
 * "taken" counts children with a mark rather than trusting the submitted flag alone, so a room
 * that was submitted and then had a child added shows as incomplete rather than quietly done.
 */
export function classProgress({ children = [], marked = new Set(), day = null } = {}) {
  const taken = children.filter((child) => marked.has(child.id)).length
  return {
    expected: children.length,
    taken,
    complete: children.length > 0 && taken === children.length,
    submittedAt: day?.submitted_at || null,
    finalizedAt: day?.finalized_at || null,
    state: day?.finalized_at ? 'finalized' : day?.submitted_at ? 'submitted' : taken ? 'in_progress' : 'not_started',
  }
}

/** Children the office should look at, worst first. */
export function watchList(children, threshold = 3) {
  return children
    .filter((child) => child.counts.monitoringAbsences >= threshold)
    .sort((a, b) =>
      b.counts.monitoringAbsences - a.counts.monitoringAbsences ||
      String(a.name).localeCompare(String(b.name)))
}

/** Absences still waiting on a note, oldest first, because those are the ones going stale. */
export function pendingDocumentation(marks, students) {
  const byId = new Map(students.map((child) => [child.id, child]))
  return marks
    .filter((mark) => mark.status === 'absent' && mark.documentation_status === 'pending' && mark.finalized_at)
    .map((mark) => ({ studentId: mark.student_id, name: byId.get(mark.student_id)?.name || `Student ${mark.student_id}`, day: mark.day }))
    .sort((a, b) => a.day.localeCompare(b.day) || a.name.localeCompare(b.name))
}
