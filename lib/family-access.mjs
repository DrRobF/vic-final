// What a family may see, and what they may not.
//
// No database in here. The rules below are the whole security model of the family portal, so they
// are written where they can be tested rather than spread across a handler.

import { countsFor } from './student-attendance-rules.mjs'

export const RELATIONSHIPS = ['Mother', 'Father', 'Guardian', 'Grandparent', 'Foster parent', 'Other']

export function normalizeEmail(value) {
  const email = String(value || '').trim().toLowerCase()
  if (!email || email.length > 254 || !/^[^@\s]+@[^@\s.]+\.[^@\s]+$/.test(email)) return ''
  return email
}

/**
 * Which children this signed-in person may see.
 *
 * Three conditions, all required:
 *   the address is confirmed by Supabase -- otherwise typing a neighbour's address into the
 *   roster would be enough to read their child's record;
 *   a link exists for that exact address;
 *   can_view is still true on it.
 *
 * Returns [] for anyone who is not a guardian, which is also the right answer for a teacher who
 * happens to open the family page.
 */
export function visibleChildren({ authUser, links } = {}) {
  const email = normalizeEmail(authUser?.email)
  if (!email) return []
  if (!authUser?.email_confirmed_at && !authUser?.confirmed_at) return []
  return (links || [])
    .filter((link) => link?.can_view && normalizeEmail(link.email) === email)
    .map((link) => link.student_id)
}

/**
 * What a parent is shown about their own child.
 *
 * Deliberately narrower than the staff view, and the omissions are the point:
 *
 *   PROVISIONAL MARKS ARE NOT SHOWN. A register half-taken at 9:05 is not the record. A parent
 *   reading "absent" for a child who was on a late bus will ring the office, and they will be
 *   right to.
 *
 *   STAFF NOTES ARE NOT SHOWN. The note field on a mark is where a teacher writes things for
 *   other staff. It is not a parent-facing field and must never be treated as one.
 *
 *   THE DOCUMENTATION STATUS IS SHOWN, because "we have your note" versus "we are still waiting"
 *   is the single most useful thing a parent can learn here, and it saves a phone call.
 *
 *   NO THRESHOLD BANDS AND NO WATCH LIST. Those are prompts for staff to go and ask. A family
 *   should hear that from a person, not discover it on a dashboard.
 */
export function childSummary({ child, marks = [], grades = [], baseline = null, monitoringStart = '' } = {}) {
  const finalized = marks.filter((mark) => mark.finalized_at)
  const counts = countsFor({ marks, baseline, monitoringStart })
  return {
    id: child.id,
    name: child.name,
    grade: child.grade_level === 0 ? 'Kindergarten' : child.grade_level == null ? '' : `Grade ${child.grade_level}`,
    attendance: {
      absences: counts.total,
      tardies: counts.tardies,
      awaitingNote: counts.pending,
      // Only told to a family when the school actually knows it.
      unexcused: counts.classificationKnown ? counts.unexcused : null,
      carriedIn: counts.priorAbsences || 0,
      carriedThrough: counts.coverageThrough,
    },
    recentDays: finalized
      .filter((mark) => mark.status !== 'present')
      .sort((a, b) => b.day.localeCompare(a.day))
      .slice(0, 30)
      .map((mark) => ({
        day: mark.day,
        status: mark.status,
        documentation: mark.documentation_status,
        // note is intentionally absent.
      })),
    grades: grades
      .slice()
      .sort((a, b) => b.week_of.localeCompare(a.week_of))
      .map((row) => ({
        week: row.week_of,
        subject: row.subject,
        score: row.not_graded ? null : (row.score === null ? null : Number(row.score)),
        notGraded: !!row.not_graded,
      })),
  }
}

/** A guardian a school is about to link. */
export function guardianEntry({ email, name, relationship } = {}) {
  const address = normalizeEmail(email)
  if (!address) return { error: 'Give a valid email address for the guardian.' }
  const who = String(name || '').trim().slice(0, 120)
  const rel = String(relationship || '').trim().slice(0, 40)
  if (rel && !RELATIONSHIPS.includes(rel)) return { error: 'That is not a relationship this list uses.' }
  return { row: { email: address, name: who, relationship: rel } }
}

/** Group links for the admin screen: one row per child, with the grown-ups attached. */
export function familyRows(students, links) {
  const byStudent = new Map()
  for (const link of links || []) {
    if (!byStudent.has(link.student_id)) byStudent.set(link.student_id, [])
    byStudent.get(link.student_id).push({
      email: link.email,
      name: link.name || '',
      relationship: link.relationship || '',
      canView: !!link.can_view,
      linked: !!link.linked_at,
    })
  }
  return (students || []).map((child) => ({
    id: child.id,
    name: child.name,
    studentId: child.studentId || '',
    rosterEmail: child.rosterEmail || '',
    guardians: (byStudent.get(child.id) || []).sort((a, b) => a.email.localeCompare(b.email)),
  }))
}

/**
 * Guardians the roster already knows about but nobody has linked.
 *
 * The importer writes Guardian Email onto the child, so a school that filled that column has
 * already done this work and should not be asked to do it twice.
 */
export function unlinkedFromRoster(students, links) {
  const linked = new Set((links || []).map((link) => `${link.student_id}|${normalizeEmail(link.email)}`))
  return (students || [])
    .map((child) => ({ child, email: normalizeEmail(child.rosterEmail) }))
    .filter(({ child, email }) => email && !linked.has(`${child.id}|${email}`))
    .map(({ child, email }) => ({ studentId: child.id, name: child.name, email }))
}
