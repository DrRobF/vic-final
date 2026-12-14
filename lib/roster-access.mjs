import { accountUnavailable } from './admin-management.mjs'
import { requiresPasswordChange } from './password-policy.mjs'
import { ROSTER_ROLES } from './roster-import.js'

/**
 * Who may import a school's roster.
 *
 * Until now the answer was a constant: lib/roster-import.js exported one Gmail address and five
 * admin endpoints compared the caller against it. That made the roster importer unusable by the
 * only people who would ever pay for it, which is the single thing most in the way of selling
 * AskVic to a school.
 *
 * The replacement is the check the leadership half of AskVic has always used: a row in
 * ap_memberships joining this person to this school. Nothing new is trusted -- memberships already
 * gate the staff board, hiring, walkthroughs and payroll, so a person who can already see a
 * school's staff attendance is exactly the person who can import its children.
 *
 * Deliberately NOT checking ap_entitlements the way requirePrincipal does. An entitlement is a
 * licensing fact about a person; a membership is an authorisation fact about a school. Tying roster
 * access to a licence would mean an expired card locks a school out of its own student records,
 * which is not a thing a student system should ever do.
 */
export function rosterVerdict({ user, profile, membership }) {
  if (!user?.id) return { status: 401, error: 'Sign in to continue.' }
  if (accountUnavailable(user)) return { status: 403, error: 'This account has been removed. Contact your school administrator.' }
  if (requiresPasswordChange(user)) return { status: 403, error: 'Choose your personal password before using VIC.', passwordChangeRequired: true }
  const role = String(profile?.role || '').toLowerCase()
  if (!profile?.id || !['teacher', 'principal'].includes(role)) {
    return { status: 403, error: 'An approved school leader account is required.' }
  }
  if (!membership?.role || !ROSTER_ROLES.includes(membership.role)) {
    return { status: 403, error: 'You do not have permission to manage this school’s roster.' }
  }
  return { ok: true, role, membershipRole: membership.role }
}

export function validSchoolId(value) {
  return typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
}
