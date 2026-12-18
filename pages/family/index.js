import Head from 'next/head'
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'

// A family's view of their own child.
//
// Written for someone who opens it twice a year on a phone, so: plain words, no jargon, no
// abbreviations a school uses internally, and nothing that needs explaining.
//
// What is deliberately not here matters as much as what is. No threshold bands, no watch list, no
// staff notes, no provisional marks. A family should hear concern from a person who knows their
// child, not find it on a dashboard at ten at night.

const STATUS_WORDS = {
 absent: 'Absent',
 tardy: 'Late',
 early_out: 'Went home early',
 remote: 'Working from home',
 present: 'Present',
}
const DOC_WORDS = {
 pending: 'We are still waiting on a note',
 excused: 'Excused',
 unexcused: 'No note received',
 none: '',
}
const SUBJECT_WORDS = {
 math: 'Math', ela: 'ELA', vocabulary: 'Vocabulary', science: 'Science', social_studies: 'Social Studies',
}

export default function FamilyPortal() {
 const [state, setState] = useState('loading')
 const [data, setData] = useState(null)
 const [error, setError] = useState('')

 useEffect(() => {
  (async () => {
   const { data: { session } } = await supabase.auth.getSession()
   if (!session) { setState('signedout'); return }
   try {
    const r = await fetch('/api/family/child', { headers: { Authorization: `Bearer ${session.access_token}` } })
    const d = await r.json().catch(() => ({}))
    if (!r.ok) throw new Error(d.error || 'Could not open your child’s record.')
    setData(d); setState(d.children.length ? 'ready' : 'nochild')
   } catch (e) { setError(e.message); setState('error') }
  })()
 }, [])

 const weeks = (grades) => {
  const by = new Map()
  for (const g of grades) {
   if (!by.has(g.week)) by.set(g.week, [])
   by.get(g.week).push(g)
  }
  return [...by.entries()].slice(0, 8)
 }

 return <main className="wrap">
  <Head><title>Your child’s record | AskVic</title><meta name="robots" content="noindex" /></Head>

  {state === 'loading' && <p role="status">Opening your child’s record…</p>}

  {state === 'signedout' && <>
   <h1>See your child’s record</h1>
   <p>You are not signed in on this device. <a href="/family-login">Ask for a sign-in link</a> and we will email you one.</p>
  </>}

  {state === 'error' && <><h1>Something went wrong</h1><p role="alert">{error}</p><p><a href="/family-login">Ask for a new sign-in link</a></p></>}

  {state === 'nochild' && <>
   <h1>Nothing to show yet</h1>
   <p>This address is not linked to a child at the moment. If that is not right, contact your school office — they can check which address they have for you.</p>
  </>}

  {state === 'ready' && <>
   <p className="eyebrow">{data.school.name}</p>
   <h1>{data.children.length === 1 ? data.children[0].name : 'Your children'}</h1>

   {data.children.map(child => <section key={child.id} className="child">
    {data.children.length > 1 && <h2>{child.name}</h2>}
    {child.grade && <p className="fine">{child.grade}</p>}

    <div className="cards">
     <div className="stat"><strong>{child.attendance.absences}</strong><span>days absent</span></div>
     <div className="stat"><strong>{child.attendance.tardies}</strong><span>days late</span></div>
     {child.attendance.unexcused !== null
      ? <div className="stat"><strong>{child.attendance.unexcused}</strong><span>without a note</span></div>
      : <div className="stat"><strong>—</strong><span>excused split not recorded</span></div>}
     {child.attendance.awaitingNote > 0 &&
      <div className="stat"><strong>{child.attendance.awaitingNote}</strong><span>waiting on a note from you</span></div>}
    </div>

    {child.attendance.carriedIn > 0 && <p className="fine">
     Includes {child.attendance.carriedIn} days recorded before your school started using AskVic{child.attendance.carriedThrough ? `, up to ${child.attendance.carriedThrough}` : ''}.
    </p>}

    <h3>Days not in school</h3>
    {child.recentDays.length === 0
     ? <p className="fine">None recorded. Your child has been in every day.</p>
     : <ul className="days">
        {child.recentDays.map(d => <li key={`${d.day}-${d.status}`}>
         <strong>{d.day}</strong> — {STATUS_WORDS[d.status] || d.status}
         {DOC_WORDS[d.documentation] ? <span className="doc"> · {DOC_WORDS[d.documentation]}</span> : ''}
        </li>)}
       </ul>}

    <h3>Weekly grades</h3>
    {child.grades.length === 0
     ? <p className="fine">No grades have been entered yet.</p>
     : weeks(child.grades).map(([week, rows]) => <div key={week} className="week">
        <h4>Week of {week}</h4>
        <ul className="scores">
         {rows.map(g => <li key={g.subject}>
          <span>{SUBJECT_WORDS[g.subject] || g.subject}</span>
          <strong>{g.notGraded ? 'Not graded' : g.score === null ? '—' : g.score}</strong>
         </li>)}
        </ul>
       </div>)}
   </section>)}

   <p className="fine foot">
    Something here look wrong? Contact the school office — they can correct it. This page shows the school’s finalised record, so a change may take a day to appear.
   </p>
  </>}

  <style jsx>{`
   .wrap{max-width:720px;margin:0 auto;padding:40px 20px 80px;font:16px/1.65 system-ui;color:var(--vic-text-primary)}
   .eyebrow{text-transform:uppercase;letter-spacing:.12em;font-weight:800;font-size:12px;color:var(--vic-text-secondary);margin:0}
   h1{font-size:clamp(28px,5vw,40px);margin:4px 0 20px}
   h2{font-size:24px;margin:28px 0 4px}
   h3{font-size:18px;margin:28px 0 8px}
   h4{font-size:15px;margin:14px 0 4px;color:var(--vic-text-secondary)}
   .fine{color:var(--vic-text-secondary);font-size:14px}
   .child{border-top:1px solid var(--vic-border-soft);padding-top:18px;margin-top:18px}
   .cards{display:flex;flex-wrap:wrap;gap:12px;margin:16px 0}
   .stat{flex:1;min-width:130px;border:1px solid var(--vic-border-soft);border-radius:12px;padding:14px}
   .stat strong{display:block;font-size:28px;line-height:1.1}
   .stat span{font-size:13px;color:var(--vic-text-secondary)}
   .days{padding-left:20px;line-height:1.9;margin:0}
   .doc{color:var(--vic-text-secondary)}
   .scores{list-style:none;padding:0;margin:0;display:grid;gap:4px}
   .scores li{display:flex;justify-content:space-between;border-bottom:1px solid var(--vic-border-soft);padding:7px 0}
   .foot{margin-top:36px;border-top:1px solid var(--vic-border-soft);padding-top:16px}
  `}</style>
 </main>
}
