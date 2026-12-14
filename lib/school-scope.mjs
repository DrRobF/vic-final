// Which school's children am I looking at?
//
// Three endpoints -- the student list, homerooms and the register -- answered this by assuming
// AskVic had exactly one school, and all three said so in their own comments. The register
// resolved a teacher's school by counting the schools on the instance and refusing if there was
// more than one; the student list and homerooms simply read every class there was.
//
// That was honest while it was true. It stops being true the moment a second school signs up, and
// the failures are not subtle:
//   - the student list would show one school's leader another school's children, with usernames;
//   - homerooms writes the whole set at once -- the classes you name become homerooms and every
//     other class stops being one -- so School A saving its homerooms would have switched off
//     School B's, and School B's register would have emptied the next morning with nobody able to
//     see why.
//
// classes.school_id now exists, so the question has a real answer. These helpers are the answer,
// in one place, with no database in them so they can be tested.

/**
 * The school this request is about.
 *
 * A leader's school comes from their ap_memberships row -- the authorisation already checked.
 * A teacher has no membership, so it comes from the classes they teach. A teacher whose classes
 * belong to no school yet gets nothing, which is the honest answer and the one that tells them
 * to go and ask their principal, rather than silently handing them whichever school existed.
 */
export function resolveSchoolId({ membership, classes } = {}) {
  if (membership?.school_id) return String(membership.school_id)
  const placed = (classes || []).find((row) => row?.school_id)
  return placed ? String(placed.school_id) : ''
}

/** The classes at this school, from a list that may span several. */
export function classesAtSchool(classes, schoolId) {
  if (!schoolId) return []
  return (classes || []).filter((row) => String(row?.school_id || '') === String(schoolId))
}

/** The children enrolled in any of these classes. */
export function enrolledStudentIds(enrolments, classIds) {
  const allowed = new Set((classIds || []).map(Number))
  return [...new Set((enrolments || [])
    .filter((row) => allowed.has(Number(row?.class_id)))
    .map((row) => row?.student_id)
    .filter((id) => id !== null && id !== undefined))]
}

/**
 * A school's children: those in its classes, plus those on its roster who have no class yet.
 *
 * The second half matters on the screen that exists to show who is not ready. A child imported on
 * Monday who gets a timetable on Wednesday belongs to the school on Monday, and leaving them out
 * would hide exactly the children a principal opened the page to find.
 */
export function mergeStudents(...lists) {
  const byId = new Map()
  for (const list of lists) for (const row of list || []) if (row?.id !== undefined) byId.set(row.id, row)
  return [...byId.values()].sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')))
}

/** Does this child belong to this school? Used before any write that names one. */
export function studentIsAtSchool(student, schoolId, enrolledIds) {
  if (!student || !schoolId) return false
  if (String(student.school_id || '') === String(schoolId)) return true
  return new Set((enrolledIds || []).map(Number)).has(Number(student.id))
}
