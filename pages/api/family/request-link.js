import { createClient } from '@supabase/supabase-js'
import { normalizeEmail } from '../../../lib/family-access.mjs'

// Send a family their sign-in link.
//
// Always answers the same way, whatever the address. A school's family portal must not be a way
// to find out which parents a school holds addresses for -- "no such family" and "link sent" have
// to be indistinguishable from outside, so the only honest answer is the one that reveals nothing.
//
// No account is created here either. A link is only generated for an address a school has already
// linked to a child; everyone else gets the same cheerful nothing.

function serverClient(key) {
 return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, key, {
  auth: { autoRefreshToken: false, persistSession: false },
 })
}

const SAME_ANSWER = { success: true }

export default async function handler(req, res) {
 res.setHeader('Cache-Control', 'no-store')
 if (req.method !== 'POST') {
  res.setHeader('Allow', 'POST')
  return res.status(405).json({ error: 'Method not allowed.' })
 }
 const email = normalizeEmail(req.body?.email)
 if (!email) return res.status(400).json({ error: 'Enter the email address your school has for you.' })

 try {
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!service || !process.env.RESEND_API_KEY) return res.status(503).json({ error: 'Sign-in email is not set up yet. Ask your school to contact AskVic.' })
  const db = serverClient(service)

  const { data: links } = await db.from('student_guardians')
   .select('student_id').eq('email', email).eq('can_view', true).limit(1)
  if (!links?.length) return res.json(SAME_ANSWER)

  const { data, error } = await db.auth.admin.generateLink({ type: 'magiclink', email })
  if (error || !data?.properties?.hashed_token) return res.json(SAME_ANSWER)

  // The token rides in the fragment, which browsers do not send to the server or put in a
  // Referer header.
  const link = `https://www.askvic.ai/family/confirm#token_hash=${encodeURIComponent(data.properties.hashed_token)}&type=${data.properties.verification_type}`

  const response = await fetch('https://api.resend.com/emails', {
   method: 'POST',
   headers: {
    Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
    'Content-Type': 'application/json',
   },
   signal: AbortSignal.timeout(15000),
   body: JSON.stringify({
    from: process.env.REPORTS_FROM_EMAIL,
    to: [email],
    subject: 'Your link to see your child’s record',
    text: `Open this one-time link to see your child's attendance and weekly grades:\n\n${link}\n\nThe link signs you in on this device. If you did not ask for it, you can ignore this email and nothing will happen.\n\nIf you think your school has the wrong address for you, contact the school office.\n\nAskVic`,
   }),
  })
  if (!response.ok) console.error('Family sign-in email failed', { status: response.status })
  return res.json(SAME_ANSWER)
 } catch (error) {
  console.error('Family link request failed', { name: error?.name })
  // Still the same answer: a failure here must not become a way to probe addresses either.
  return res.json(SAME_ANSWER)
 }
}
