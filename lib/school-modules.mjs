// What a school has bought.
//
// AskVic is sold piece by piece -- a school may take attendance and the gradebook and not
// discipline -- so every module needs to be able to ask "is this school entitled to me?" and get
// the same answer the same way. This is that answer, with no database in it so it can be tested.
//
// The default is everything on. A school is only held to its purchases once someone sets
// ap_schools.modules_enforced, which means shipping this cannot switch anything off for Saint
// Peter's or for the founder schools.

export const MODULES = {
  lessons: 'Lesson Designer and VIC',
  attendance: 'Student attendance',
  gradebook: 'Weekly gradebook',
  discipline: 'Discipline and parent contact log',
  family: 'Family portal and contacts',
  connect: 'Group calls and texts',
  staff: 'Staff attendance, kiosk and payroll',
  walkthroughs: 'Walkthroughs and professional learning',
  hiring: 'Hiring and candidate screening',
  admissions: 'Admissions',
}

export const MODULE_KEYS = Object.keys(MODULES)

export function moduleLabel(key) {
  return MODULES[key] || key
}

export function isModule(key) {
  return Object.prototype.hasOwnProperty.call(MODULES, key)
}

/**
 * May this school use this module?
 *
 * Returns { allowed, reason, status }. `reason` is written for the person who will read it on a
 * screen, not for a log: a teacher who cannot open the gradebook should learn that their school
 * has not bought it, not see "403".
 *
 * `rows` are that school's school_modules rows. `enforced` is ap_schools.modules_enforced.
 */
export function moduleVerdict({ module, rows, enforced, now = new Date() } = {}) {
  if (!isModule(module)) return { allowed: false, status: 'unknown', reason: 'That is not something AskVic offers.' }
  // Not enforced: every existing school, and every founder school, keeps everything.
  if (!enforced) return { allowed: true, status: 'open', reason: '' }

  const row = (rows || []).find((item) => item?.module === module)
  if (!row) {
    return { allowed: false, status: 'not_bought', reason: `${moduleLabel(module)} is not part of your school’s plan.` }
  }
  if (row.status === 'suspended') {
    return { allowed: false, status: 'suspended', reason: `${moduleLabel(module)} is paused for your school. Your principal can turn it back on.` }
  }
  // An expiry in the past ends a trial. No expiry means it does not expire, which is what a paid
  // module and a founder school both look like.
  if (row.expires_at && new Date(row.expires_at).getTime() <= now.getTime()) {
    return { allowed: false, status: 'expired', reason: `Your school’s access to ${moduleLabel(module)} has ended.` }
  }
  return { allowed: true, status: row.status === 'trial' ? 'trial' : 'active', reason: '' }
}

/** Everything this school may use, for building a menu that hides what they have not bought. */
export function allowedModules({ rows, enforced, now = new Date() } = {}) {
  return MODULE_KEYS.filter((module) => moduleVerdict({ module, rows, enforced, now }).allowed)
}

/** Days left on a trial, for a banner. Null when it does not expire or has already ended. */
export function daysLeft(row, now = new Date()) {
  if (!row?.expires_at) return null
  const ms = new Date(row.expires_at).getTime() - now.getTime()
  if (ms <= 0) return null
  return Math.ceil(ms / 86400000)
}
