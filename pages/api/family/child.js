import { createClient } from '@supabase/supabase-js'
import { readBearerToken } from '../../../lib/server-auth'
import { visibleChildren, childSummary } from '../../../lib/family-access.mjs'
import { moduleVerdict } from '../../../lib/school-modules.mjs'

// What a family sees.
//
// The only endpoint in AskVic whose caller is not school staff, which is why the access check is
// at the top and does not depend on anything the caller sends. The request carries no student id
// and no school id: the children come from the signed-in address and nowhere else, so there is no
// parameter to tamper with.

function serverClient(key) {
 return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, key, {
  auth: { autoRefreshToken: false, persistSession: false },
 })
}

export default async function handler(req, res) {
 res.setHeader('Cache-Control', 'private, no-store')
 if (req.method !== 'GET') {
  res.setHeader('Allow', 'GET')
  return res.status(405).json({ error: 'Method not allowed.' })
 }
 try {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const publishable = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !publishable || !service) return res.status(500).json({ error: 'Server authentication is not configured.' })

  const token = readBearerToken(req)
  if (!token) return res.status(401).json({ error: 'Sign in to see your child’s record.' })
  const { data: { user }, error } = await serverClient(publishable).auth.getUser(token)
  if (error || !user?.id) return res.status(401).json({ error: 'That sign-in link has expired. Ask for a new one.' })

  const db = serverClient(service)
  const email = String(user.email || '').toLowerCase()
  const { data: links, error: linkError } = await db.from('student_guardians')
   .select('school_id, student_id, email, can_view').eq('email', email).limit(50)
  if (linkError) throw linkError

  const allowed = visibleChildren({ authUser: user, links: links || [] })
  if (!allowed.length) {
   // Deliberately the same answer whether the address has no links, has only withdrawn ones, or
   // is simply not confirmed yet. A family portal should not be a way to find out which
   // addresses a school holds.
   return res.status(200).json({ children: [], school: null })
  }

  const schoolId = (links || []).find(l => allowed.includes(l.student_id))?.school_id
  const { data: school } = await db.from('ap_schools').select('id, name, modules_enforced').eq('id', schoolId).maybeSingle()
  const { data: moduleRows } = await db.from('school_modules').select('module, status, expires_at').eq('school_id', schoolId)
  const licence = moduleVerdict({ module: 'family', rows: moduleRows || [], enforced: !!school?.modules_enforced })
  if (!licence.allowed) return res.status(403).json({ error: 'Your school has not turned on the family portal.' })

  const [{ data: kids }, { data: marks }, { data: grades }, { data: baselines }, { data: monitoring }] = await Promise.all([
   db.from('users').select('id, name, grade_level').in('id', allowed).limit(50),
   db.from('student_attendance')
    .select('student_id, day, status, documentation_status, finalized_at')
    .eq('school_id', schoolId).in('student_id', allowed).limit(10000),
   db.from('student_weekly_grades')
    .select('student_id, week_of, subject, score, not_graded')
    .eq('school_id', schoolId).in('student_id', allowed).order('week_of', { ascending: false }).limit(2000),
   db.from('student_attendance_baselines')
    .select('student_id, prior_absences, prior_unexcused, coverage_through, classification_known')
    .eq('school_id', schoolId).in('student_id', allowed).limit(50),
   db.from('school_attendance_monitoring')
    .select('starts_on').eq('school_id', schoolId).order('starts_on', { ascending: false }).limit(1),
  ])

  const baselineBy = new Map((baselines || []).map(b => [b.student_id, b]))
  const monitoringStart = monitoring?.[0]?.starts_on || ''

  // Mark this address as having actually signed in, so the school can see who has reached the
  // portal and who still needs chasing.
  await db.from('student_guardians').update({ linked_at: new Date().toISOString() })
   .eq('email', email).is('linked_at', null)

  return res.json({
   school: { name: school?.name || 'Your school' },
   children: (kids || []).map(child => childSummary({
    child: { id: child.id, name: child.name || 'Your child', grade_level: child.grade_level },
    marks: (marks || []).filter(m => m.student_id === child.id),
    grades: (grades || []).filter(g => g.student_id === child.id),
    baseline: baselineBy.get(child.id) || null,
    monitoringStart,
   })),
  })
 } catch {
  return res.status(503).json({ error: 'Could not open your child’s record. Please try again.' })
 }
}
