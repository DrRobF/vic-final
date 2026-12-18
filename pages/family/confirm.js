import { useEffect, useRef, useState } from 'react'
import Head from 'next/head'
import { supabase } from '../../lib/supabase'

// Exchanges a family's one-time link for a session, then opens their child's record.

export default function ConfirmFamilySignin() {
 const started = useRef(false)
 const [error, setError] = useState('')
 useEffect(() => {
  if (started.current) return
  started.current = true
  const params = new URLSearchParams(window.location.hash.replace(/^#/, ''))
  const tokenHash = params.get('token_hash')
  const type = params.get('type') || 'magiclink'
  // Take the one-time credential out of browser history before spending it.
  window.history.replaceState(null, '', '/family/confirm')
  if (!tokenHash) { setError('That link is missing part of its address. Please request a new one.'); return }
  supabase.auth.verifyOtp({ token_hash: tokenHash, type })
   .then(({ error: otpError }) => {
    if (otpError) throw new Error('That link has already been used or has expired.')
    window.location.replace('/family')
   })
   .catch(e => setError(e.message))
 }, [])
 return <>
  <Head><title>Opening your child’s record | AskVic</title><meta name="referrer" content="no-referrer" /><meta name="robots" content="noindex" /></Head>
  <main style={{ maxWidth: 620, margin: '12vh auto', padding: 32, textAlign: 'center', font: '16px/1.6 system-ui' }}>
   <h1>{error ? 'That link did not work' : 'Opening your child’s record…'}</h1>
   {error
    ? <><p role="alert">{error}</p><p><a href="/family-login">Ask for a new link</a></p></>
    : <p role="status">Please keep this page open for a moment.</p>}
  </main>
 </>
}
