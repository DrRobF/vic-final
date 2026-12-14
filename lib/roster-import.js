// Kept because five other admin endpoints still import it (accounts, account-actions, classrooms,
// create-student, reset-demo-password). The roster importer no longer uses it: a school's roster is
// now gated on ap_memberships, so the principal who bought AskVic can import their own children.
// Those five endpoints are the next thing to move onto the same check.
export const ADMIN_EMAIL = 'drrobfurman@gmail.com'
export const STUDENT_EMAIL_DOMAIN = 'students.askvic.ai'
export const ROSTER_ROLES = ['owner', 'principal', 'admin']

export const REQUIRED_ROSTER_FIELDS = [
  'First Name', 'Last Name', 'Student ID', 'Grade', 'VIC Username', 'Temporary Password',
]

// Columns a school may add to the same upload, in the same file. One roster carries everything
// attendance, the gradebook, placement and family announcements need, because asking a school to
// upload its children three times is how a system earns a reputation for being a chore.
// All optional: a school that only wants VIC lessons ignores every one of them.
export const OPTIONAL_ROSTER_FIELDS = [
  'Homeroom', 'Class Codes', 'Family Phone', 'Family Contact Name', 'Relationship',
  'Preferred Language', 'Guardian Email', 'Enrollment Status',
]

// Saint Peter's own class codes. These used to be the ONLY way a row found a class, which is why no
// other school could import anything: a buyer has none of these codes and every row failed before it
// reached a write. They survive as a fallback lookup, not a requirement -- if a school already has a
// class on one of these codes the importer still finds it, and if it does not, placement falls through
// to the Homeroom column or to a class named after the grade.
export const LEGACY_CLASS_CODES_BY_GRADE = {
  K: ['KGM26', 'KGE26'],
  '1': ['G1M26', 'G1E26'],
  '2': ['G2M26', 'G2E26'],
  '3': ['G3M26', 'G3E26'],
  '4': ['G4M26', 'G4E26'],
  '5': ['G5M26', 'G5E26'],
  '6': ['G6M26', 'G6E26'],
}

// K-12, matching the Lesson Designer, which has covered 3-12 since November while this importer
// still refused anything above grade 6.
export function normalizeGrade(value) {
  const grade = String(value || '').trim().toLowerCase()
  if (['k', 'kg', 'kindergarten', '0'].includes(grade)) return 'K'
  const match = grade.match(/^(?:grade\s*)?([1-9]|1[0-2])(?:st|nd|rd|th)?$/)
  return match?.[1] || null
}

export function gradeNumber(grade) {
  return grade === 'K' ? 0 : Number(grade)
}

export function defaultClassName(grade) {
  return grade === 'K' ? 'Kindergarten' : `Grade ${grade}`
}

// A roster's phone column is typed by a person, so it arrives as (772) 562-1963, 772-562-1963,
// 7725621963 or 1 772 562 1963. Stored E.164 once, or rejected with a reason -- never stored in
// whatever shape it came in and left for the dialer to puzzle out.
// US and Canada only for now, which is what the schools in question have. An already-E.164
// international number is passed through, so this does not have to be revisited to accept one.
export function normalizeFamilyPhone(value) {
  const raw = String(value || '').trim()
  if (!raw) return { phone: '', error: '' }
  if (/^\+[1-9][0-9]{7,14}$/.test(raw)) return { phone: raw, error: '' }
  const digits = raw.replace(/[^0-9]/g, '')
  if (digits.length === 10) return { phone: `+1${digits}`, error: '' }
  if (digits.length === 11 && digits.startsWith('1')) return { phone: `+${digits}`, error: '' }
  return { phone: '', error: 'Family Phone must be a 10-digit US number or start with + and a country code.' }
}

// The school's own student number, stored on users.state_student_id. Optional at validation so no
// school's existing working file suddenly breaks.
export function normalizeStudentId(value) {
  const id = String(value || '').trim().replace(/\s+/g, ' ')
  if (!id) return { studentId: '', error: '' }
  if (id.length > 40) return { studentId: '', error: 'Student ID must be 40 characters or fewer.' }
  return { studentId: id, error: '' }
}

export function normalizeUsername(value) {
  const username = String(value || '').trim().toLowerCase()
  if (!username || username.includes('@') || !/^[a-z0-9][a-z0-9._-]*$/.test(username)) return null
  return username
}

export function normalizeGuardianEmail(value) {
  const email = String(value || '').trim().toLowerCase()
  if (!email) return { email: '', error: '' }
  if (email.length > 254 || !/^[^@\s]+@[^@\s.]+\.[^@\s]+$/.test(email)) {
    return { email: '', error: 'Guardian Email must be a valid email address.' }
  }
  return { email, error: '' }
}

// Blank means "the school did not say", which is different from "enrolled". A blank leaves whatever
// the record already has, so a re-import of this year's new children cannot quietly re-enroll a
// child the office withdrew last month.
export function normalizeEnrollmentStatus(value) {
  const status = String(value || '').trim().toLowerCase()
  if (!status) return { status: '', error: '' }
  if (!['enrolled', 'withdrawn', 'test'].includes(status)) {
    return { status: '', error: 'Enrollment Status must be enrolled, withdrawn, or test.' }
  }
  return { status, error: '' }
}

export function normalizeClassCodes(value) {
  const raw = String(value || '').trim()
  if (!raw) return { codes: [], error: '' }
  const codes = [...new Set(raw.split(/[,;]/).map((code) => code.trim().toUpperCase()).filter(Boolean))]
  if (codes.length > 10) return { codes: [], error: 'A student may be listed in at most 10 class codes.' }
  if (codes.some((code) => !/^[A-Z0-9-]{3,20}$/.test(code))) {
    return { codes: [], error: 'Class Codes must be 3-20 letters, numbers, or hyphens, separated by commas.' }
  }
  return { codes, error: '' }
}

export function normalizeHomeroom(value) {
  const name = String(value || '').trim().replace(/\s+/g, ' ')
  if (!name) return { homeroom: '', error: '' }
  if (name.length > 60) return { homeroom: '', error: 'Homeroom must be 60 characters or fewer.' }
  return { homeroom: name, error: '' }
}

export function cleanName(firstName, lastName) {
  return [firstName, lastName]
    .map((part) => String(part || '').trim().replace(/\s+/g, ' '))
    .filter(Boolean)
    .join(' ')
}

// --- Class codes -----------------------------------------------------------
// class_code stays globally unique, because /api/join-class and /api/validate-class-code look a code
// up with no school filter -- a child typing a join code has not told us their school yet; the code
// is how they tell us. So a generated code has to be unlikely to collide with any other school's,
// which is what the school prefix and the random tail are for.

// No O/0/I/1: a code gets read off a printed card by a seven-year-old.
export const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export function schoolCodePrefix(name) {
  const letters = String(name || '').toUpperCase().replace(/[^A-Z0-9]/g, '')
  return (letters.slice(0, 3) || 'SCH').padEnd(3, 'X')
}

export function randomSuffix(bytes, length = 4) {
  let suffix = ''
  for (let index = 0; index < length; index += 1) {
    suffix += CODE_ALPHABET[(bytes[index] ?? 0) % CODE_ALPHABET.length]
  }
  return suffix
}

export function makeClassCode(prefix, grade, suffix) {
  return `${schoolCodePrefix(prefix)}${grade === 'K' ? 'K' : grade}${suffix}`.toUpperCase()
}

// --- Row validation --------------------------------------------------------

export function validateRosterRows(rows) {
  if (!Array.isArray(rows)) return { rows: [], error: 'The roster payload must be an array.' }
  if (rows.length > 1000) return { rows: [], error: 'A roster may contain at most 1,000 students.' }

  const usernames = new Set()
  return {
    rows: rows.map((source, index) => {
      const rowNumber = index + 2
      const username = normalizeUsername(source?.['VIC Username'])
      const grade = normalizeGrade(source?.['Grade'])
      const name = cleanName(source?.['First Name'], source?.['Last Name'])
      const password = typeof source?.['Temporary Password'] === 'string' ? source['Temporary Password'] : ''
      const { phone, error: phoneError } = normalizeFamilyPhone(source?.['Family Phone'])
      const { studentId, error: studentIdError } = normalizeStudentId(source?.['Student ID'])
      const { homeroom, error: homeroomError } = normalizeHomeroom(source?.['Homeroom'])
      const { codes, error: codesError } = normalizeClassCodes(source?.['Class Codes'])
      const { email: guardianEmail, error: guardianError } = normalizeGuardianEmail(source?.['Guardian Email'])
      const { status: enrollmentStatus, error: statusError } = normalizeEnrollmentStatus(source?.['Enrollment Status'])
      const errors = []
      if (!name) errors.push('First Name and/or Last Name is required.')
      if (!username) errors.push('VIC Username must contain only letters, numbers, periods, underscores, or hyphens and cannot contain @.')
      if (!password) errors.push('Temporary Password is required.')
      if (!grade) errors.push('Grade must be Kindergarten or grade 1 through 12.')
      for (const message of [phoneError, studentIdError, homeroomError, codesError, guardianError, statusError]) {
        if (message) errors.push(message)
      }
      if (username && usernames.has(username)) errors.push('VIC Username is duplicated in this CSV.')
      if (username) usernames.add(username)
      return {
        rowNumber,
        name,
        username,
        email: username ? `${username}@${STUDENT_EMAIL_DOMAIN}` : '',
        grade,
        homeroom,
        classCodes: codes,
        legacyClassCodes: grade ? LEGACY_CLASS_CODES_BY_GRADE[grade] ?? [] : [],
        studentId,
        guardianEmail,
        enrollmentStatus,
        familyPhone: phone,
        familyContactName: String(source?.['Family Contact Name'] || '').trim().slice(0, 120),
        familyRelationship: String(source?.['Relationship'] || '').trim().slice(0, 60),
        familyLanguage: String(source?.['Preferred Language'] || '').trim().slice(0, 40),
        valid: errors.length === 0,
        errors,
        password,
      }
    }),
  }
}

// --- Placement -------------------------------------------------------------

/**
 * Decides where a row's child should be enrolled, given the classes this school already has.
 *
 * Four steps, most explicit first. A school that says where a child goes is always obeyed; a school
 * that says nothing still gets its children placed somewhere sensible rather than an error.
 *
 *   1. Class Codes named in the CSV -- but only codes belonging to THIS school. A code from another
 *      school is reported, never silently honoured: that is how a child ends up on a stranger's
 *      roster.
 *   2. The Homeroom column, matched by name against this school's classes.
 *   3. Saint Peter's legacy grade codes, where this school happens to have them. This is what keeps
 *      the existing production import behaving exactly as it does today.
 *   4. Nothing matched -- ask for a homeroom class named after the grade to be created.
 *
 * Returns the class ids to enroll into, plus any class that still has to be created, plus anything
 * the school should be told about. It creates nothing and writes nothing itself.
 */
export function placeRow(row, schoolClasses) {
  const byCode = new Map(schoolClasses.map((item) => [String(item.class_code || '').toUpperCase(), item]))
  const byName = new Map(schoolClasses.map((item) => [String(item.class_name || '').trim().toLowerCase(), item]))
  const notices = []

  if (row.classCodes.length) {
    const found = row.classCodes.filter((code) => byCode.has(code))
    const missing = row.classCodes.filter((code) => !byCode.has(code))
    if (missing.length) notices.push(`Not a class at this school: ${missing.join(', ')}.`)
    if (found.length) return { classIds: found.map((code) => byCode.get(code).id), create: null, notices }
  }

  if (row.homeroom) {
    const existing = byName.get(row.homeroom.toLowerCase())
    if (existing) return { classIds: [existing.id], create: null, notices }
    return {
      classIds: [],
      create: { name: row.homeroom, grade: row.grade, homeroom: true },
      notices,
    }
  }

  const legacy = row.legacyClassCodes.filter((code) => byCode.has(code))
  if (legacy.length) return { classIds: legacy.map((code) => byCode.get(code).id), create: null, notices }

  const fallbackName = defaultClassName(row.grade)
  const existing = byName.get(fallbackName.toLowerCase())
  if (existing) return { classIds: [existing.id], create: null, notices }
  return { classIds: [], create: { name: fallbackName, grade: row.grade, homeroom: true }, notices }
}

/** The family contact rows a validated roster row implies. None, when the school gave no phone. */
export function familyContactFor(row, schoolId, studentId) {
  if (!row.familyPhone) return null
  return {
    student_id: studentId,
    school_id: schoolId,
    phone: row.familyPhone,
    contact_name: row.familyContactName,
    relationship: row.familyRelationship,
    preferred_language: row.familyLanguage,
    // voice_ok and sms_ok are deliberately left to their false defaults. A phone number on a roster
    // is not consent to be robocalled; the office turns those on per family.
  }
}
