import { useState } from 'react'
import Head from 'next/head'

// Families sign in with a one-time link rather than a password: a parent who uses the portal
// three times a year will not remember a password, and a forgotten-password flow is one more
// thing for a school office to field.

export default function FamilyLogin() {
 const [email, setEmail] = useState('')
 const [sent, setSent] = useState(false)
 const [busy, setBusy] = useState(false)
 const [error, setError] = useState('')

 async function send(event) {
  event.preventDefault()
  setBusy(true); setError('')
  try {
   const r = await fetch('/api/family/request-link', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
   })
   const d = await r.json().catch(() => ({}))
   if (!r.ok) throw new Error(d.error || 'Could not send the link. Please try again.')
   setSent(true)
  } catch (e) { setError(e.message) } finally { setBusy(false) }
 }

 return <main className="wrap">
  <Head><title>See your child’s record | AskVic</title><meta name="robots" content="noindex" /></Head>
  <h1>See your child’s record</h1>
  {sent
   ? <>
      <p role="status">If your school has that address on file, a sign-in link is on its way to it. It works once and opens your child’s record on this device.</p>
      <p className="fine">Nothing arrived? Check the junk folder, then contact the school office — they may have a different address for you.</p>
     </>
   : <>
      <p>Enter the email address your school has for you. We will send you a link — there is no password to remember.</p>
      <form onSubmit={send}>
       <label>Your email address
        <input type="email" required value={email} autoComplete="email" onChange={e => setEmail(e.target.value)} placeholder="you@example.com" />
       </label>
       <button type="submit" disabled={busy || !email}>{busy ? 'Sending…' : 'Send my link'}</button>
      </form>
      {error && <p className="bad" role="alert">{error}</p>}
      <p className="fine">Only an address your school has linked to your child will receive a link.</p>
     </>}
  <style jsx>{`
   .wrap{max-width:560px;margin:10vh auto;padding:32px;font:16px/1.6 system-ui;color:var(--vic-text-primary)}
   h1{font-size:32px;margin:0 0 14px}
   form{display:grid;gap:14px;margin:22px 0}
   label{display:grid;gap:6px;font-weight:700;font-size:14px}
   input{padding:12px;border:1px solid var(--vic-border-soft);border-radius:10px;font:inherit}
   button{padding:12px 16px;border:none;border-radius:10px;background:var(--vic-primary);color:#fff;font-weight:700;font:inherit;cursor:pointer}
   button:disabled{opacity:.5;cursor:default}
   .fine{color:var(--vic-text-secondary);font-size:14px}
   .bad{color:var(--vic-danger);font-weight:700}
  `}</style>
 </main>
}
