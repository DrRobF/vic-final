// Setting up attendance for a school that did not start the year in AskVic.
//
// Three small things with no database in them: the days a school was closed, the date thresholds
// count from, and the absence history a school is carrying in from whatever it used before.
//
// The last one is the reason a January buyer is possible at all. Without it AskVic tells a school
// every child has perfect attendance, which is not a gap -- it is a confident wrong answer about
// precisely the children who need attention.

import { isDay } from './student-attendance-rules.mjs'

export const BASELINE_COLUMNS = ['Student ID', 'Prior Absences', 'Prior Unexcused', 'Absences Through']

export function validateClosure({ day, reason } = {}) {
  if (!isDay(day)) return { error: 'Choose a date for the closure.' }
  const text = String(reason || '').trim().slice(0, 120)
  return { row: { day, reason: text } }
}

/**
 * The date thresholds count from.
 *
 * Must be in the past: a monitoring period starting next month would mean every child sits at zero
 * absences until it arrives, which reads as "nothing is wrong" at exactly the wrong moment.
 */
export function validateMonitoring({ startsOn, label, today } = {}) {
  if (!isDay(startsOn)) return { error: 'Choose the date to start counting from.' }
  if (today && startsOn > today) return { error: 'A counting period cannot start in the future.' }
  return { row: { starts_on: startsOn, label: String(label || '').trim().slice(0, 80) } }
}

const cell = (row, name) => String(row?.[name] ?? '').trim()

function wholeNumber(value) {
  if (value === '') return { blank: true }
  if (!/^\d{1,4}$/.test(value)) return { error: true }
  return { value: Number(value) }
}

/**
 * Turn a pasted history file into baseline rows, matched against this school's children.
 *
 * Matching is by the school's own student ID first and the VIC username second, because those are
 * the two things an export from another system is likely to share with AskVic. Names are
 * deliberately not matched on: two children called Jayden Williams is not a rare event, and
 * attaching the wrong absence history to a child is worse than failing to attach any.
 *
 * Every row that cannot be matched is reported. None is silently dropped -- a school that uploads
 * 300 children and sees "284 matched" with no list of the other 16 has learned nothing useful.
 */
export function parseBaselines({ rows, roster, today } = {}) {
  if (!Array.isArray(rows)) return { error: 'The history needs to be a list of rows.' }
  if (rows.length > 2000) return { error: 'That is more rows than one import can take.' }

  const byStudentId = new Map()
  const byUsername = new Map()
  for (const child of roster || []) {
    if (child.studentId) byStudentId.set(String(child.studentId).toLowerCase(), child)
    if (child.username) byUsername.set(String(child.username).toLowerCase(), child)
  }

  const seen = new Set()
  const parsed = rows.map((source, index) => {
    const rowNumber = index + 2
    const key = cell(source, 'Student ID') || cell(source, 'VIC Username')
    const match = byStudentId.get(key.toLowerCase()) || byUsername.get(key.toLowerCase()) || null

    const absences = wholeNumber(cell(source, 'Prior Absences'))
    const unexcused = wholeNumber(cell(source, 'Prior Unexcused'))
    const through = cell(source, 'Absences Through')

    const errors = []
    if (!key) errors.push('Give a Student ID or VIC Username so the row can be matched to a child.')
    else if (!match) errors.push(`No child at this school matches “${key}”.`)
    else if (seen.has(match.id)) errors.push('This child appears more than once in the file.')
    if (match) seen.add(match.id)

    if (absences.error || absences.blank) errors.push('Prior Absences must be a whole number.')
    if (unexcused.error) errors.push('Prior Unexcused must be a whole number, or left blank if the split is not known.')
    if (!absences.error && !absences.blank && !unexcused.error && !unexcused.blank && unexcused.value > absences.value) {
      errors.push('A child cannot have more unexcused absences than absences.')
    }
    if (!isDay(through)) errors.push('Absences Through must be the last date this total covers.')
    else if (today && through > today) errors.push('Absences Through cannot be in the future.')

    return {
      rowNumber,
      key,
      studentId: match?.id ?? null,
      name: match?.name || '',
      priorAbsences: absences.value ?? 0,
      // A blank Prior Unexcused is the honest common case: plenty of exports give a total and no
      // split. Recording nought unexcused would be a claim the school never made, so the row is
      // stored with classification_known false and the screens say the split is not known.
      priorUnexcused: unexcused.value ?? 0,
      classificationKnown: !unexcused.blank,
      coverageThrough: isDay(through) ? through : '',
      valid: errors.length === 0,
      errors,
    }
  })

  return {
    rows: parsed,
    summary: {
      total: parsed.length,
      ready: parsed.filter((row) => row.valid).length,
      skipped: parsed.filter((row) => !row.valid).length,
      splitUnknown: parsed.filter((row) => row.valid && !row.classificationKnown).length,
    },
  }
}

/** The rows to write, from a parsed set. */
export function baselineRowsFor(parsed, schoolId, source = 'import') {
  return parsed
    .filter((row) => row.valid)
    .map((row) => ({
      school_id: schoolId,
      student_id: row.studentId,
      prior_absences: row.priorAbsences,
      prior_unexcused: row.priorUnexcused,
      coverage_through: row.coverageThrough,
      classification_known: row.classificationKnown,
      source: String(source || '').slice(0, 80),
    }))
}
