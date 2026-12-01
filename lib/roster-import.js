export const ADMIN_EMAIL = 'drrobfurman@gmail.com'
export const STUDENT_EMAIL_DOMAIN = 'students.askvic.ai'
export const REQUIRED_ROSTER_FIELDS = [
  'First Name', 'Last Name', 'Student ID', 'Grade', 'VIC Username', 'Temporary Password',
]

// Columns a school may add to the same upload, in the same file. One roster now carries
// everything attendance, the gradebook and family announcements need, because asking a school
// to upload its children three times is how a system earns a reputation for being a chore.
// All optional: a school that only wants VIC lessons ignores every one of them.
export const OPTIONAL_ROSTER_FIELDS = [
  'Family Phone', 'Family Contact Name', 'Relationship', 'Preferred Language',
]

export const CLASS_CODES_BY_GRADE = {
  K: ['KGM26', 'KGE26'],
  '1': ['G1M26', 'G1E26'],
  '2': ['G2M26', 'G2E26'],
  '3': ['G3M26', 'G3E26'],
  '4': ['G4M26', 'G4E26'],
  '5': ['G5M26', 'G5E26'],
  '6': ['G6M26', 'G6E26'],
}

export function normalizeGrade(value) {
  const grade = String(value || '').trim().toLowerCase()
  if (['k', 'kg', 'kindergarten', '0'].includes(grade)) return 'K'
  const match = grade.match(/^(?:grade\s*)?([1-6])(?:st|nd|rd|th)?$/)
  return match?.[1] || null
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

// The school's own student number. Required in the CSV header since the importer was written
// and never read until now, so plenty of existing files have it filled in and plenty have it
// blank -- it stays optional at validation so no school's working file suddenly breaks.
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

export function cleanName(firstName, lastName) {
  return [firstName, lastName]
    .map((part) => String(part || '').trim().replace(/\s+/g, ' '))
    .filter(Boolean)
    .join(' ')
}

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
      const errors = []
      if (!name) errors.push('First Name and/or Last Name is required.')
      if (!username) errors.push('VIC Username must contain only letters, numbers, periods, underscores, or hyphens and cannot contain @.')
      if (!password) errors.push('Temporary Password is required.')
      if (!grade) errors.push('Grade must be Kindergarten or grade 1 through 6.')
      if (phoneError) errors.push(phoneError)
      if (studentIdError) errors.push(studentIdError)
      if (username && usernames.has(username)) errors.push('VIC Username is duplicated in this CSV.')
      if (username) usernames.add(username)
      return {
        rowNumber,
        name,
        username,
        email: username ? `${username}@${STUDENT_EMAIL_DOMAIN}` : '',
        grade,
        classCodes: grade ? CLASS_CODES_BY_GRADE[grade] : [],
        studentId,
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
