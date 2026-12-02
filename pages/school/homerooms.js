import Head from 'next/head'
import { useEffect, useMemo, useState } from 'react'
import VICHeader from '../../components/VICHeader'
import { supabase } from '../../lib/supabase'

// Who takes each child's register.
//
// One tick per grade in K-2, where a single teacher has the children all day. A real choice
// in 3-6, where three teachers share them. The page is a list of grades with radio-style
// picking inside each, because that is the shape of the decision -- not a table of every
// class with a checkbox, which invites two ticks in one grade and a refused save.

async function api(path, body) {
 const { data: { session } } = await supabase.auth.getSession()
 if (!session) { window.location.replace('/school-login?next=/school/homerooms'); throw new Error('Please sign in.') }
 const r = await fetch(path, {
  method: body ? 'POST' : 'GET',
  headers: { Authorization: `Bearer ${session.access_token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
  ...(body ? { body: JSON.stringify(body) } : {}),
 })
 const d = await r.json().catch(() => ({}))
 if (!r.ok) throw new Error(d.error || 'Something went wrong. Please try again.')
 return d
}

export default function Homerooms() {
 const [schoolId, setSchoolId] = useState('')
 const [data, setData] = useState(null)
 const [picked, setPicked] = useState(null)
 const [error, setError] = useState(''), [note, setNote] = useState(''), [busy, setBusy] = useState(false)

 useEffect(() => {
  api('/api/school/attendance', {}).then(d => {
   const first = d.schools?.[0]
   if (!first) throw new Error('No school found on your account.')
   setSchoolId(first.id)
   return api(`/api/school/homerooms?schoolId=${encodeURIComponent(first.id)}`)
  }).then(d => { setData(d); setPicked(initial(d)) }).catch(e => setError(e.message))
 }, [])

 function initial(d) {
  const set = new Set()
  for (const g of d.grades) for (const c of g.classes) if (c.isHomeroom) set.add(c.id)
  return set
 }

 // Picking inside a grade clears that grade's other pick. A grade can also have none --
 // a school part-way through setup should not be forced to tick something wrong.
 function pick(grade, classId) {
  setNote('')
  setPicked(prev => {
   const next = new Set(prev)
   const inGrade = data.grades.find(g => g.grade === grade)?.classes || []
   const wasOn = next.has(classId)
   for (const c of inGrade) next.delete(c.id)
   if (!wasOn) next.add(classId)
   return next
  })
 }

 const changed = useMemo(() => {
  if (!data || !picked) return false
  const was = initial(data)
  return was.size !== picked.size || [...picked].some(id => !was.has(id))
 }, [data, picked])

 async function save() {
  setBusy(true); setError(''); setNote('')
  try {
   const d = await api('/api/school/homerooms', { schoolId, classIds: [...picked] })
   setData(d); setPicked(initial(d))
   setNote('Saved. Registers will use these homerooms from the next attendance screen you open.')
  } catch (e) { setError(e.message) } finally { setBusy(false) }
 }

 const s = data?.summary

 return <div className="page">
  <Head><title>Homerooms | AskVic</title><meta name="robots" content="noindex" /></Head>
  <div className="shell">
   <VICHeader currentPath="/school/homerooms" />
   <main>
    <a className="back" href="/school">← Back to your school</a>
    <h1>Who takes each register</h1>
    <p className="lede">Attendance is taken once a day, so each child needs exactly one homeroom. Pick the class that owns the child&rsquo;s day — in Kindergarten to grade 2 that is usually the only class they have.</p>

    {error && <p className="bad" role="alert">{error}</p>}
    {note && <p className="good" role="status">{note}</p>}

    {!data && !error && <p className="muted">Loading your classes…</p>}

    {s && <div className="tally">
     <strong>{s.covered} of {s.students}</strong> children have a homeroom.
     {s.withoutHomeroomTotal > 0 && <> {s.withoutHomeroomTotal} still {s.withoutHomeroomTotal === 1 ? 'does' : 'do'} not: {s.withoutHomeroom.map(c => c.name).slice(0, 8).join(', ')}{s.withoutHomeroomTotal > 8 ? ', …' : ''}</>}
    </div>}

    {data?.grades.map(g => {
     const chosen = g.classes.find(c => picked?.has(c.id))
     return <section key={g.grade} className="grade">
      <div className="ghead">
       <h2>{g.grade}</h2>
       <span className={chosen ? 'tag set' : 'tag unset'}>{chosen ? `Register: ${chosen.teacher}` : 'No homeroom picked'}</span>
      </div>
      <div className="rows">
       {g.classes.map(c => {
        const on = !!picked?.has(c.id)
        return <button key={c.id} type="button" className={on ? 'row on' : 'row'} onClick={() => pick(g.grade, c.id)} aria-pressed={on}>
         <span className="mark" aria-hidden="true">{on ? '✓' : ''}</span>
         <span className="what">
          <strong>{c.name || c.code}</strong>
          <small>{c.teacher} · {c.students} {c.students === 1 ? 'child' : 'children'}</small>
         </span>
        </button>
       })}
      </div>
     </section>
    })}

    {data && <div className="actions">
     <button type="button" className="save" onClick={save} disabled={busy || !changed}>
      {busy ? 'Saving…' : changed ? 'Save homerooms' : 'No changes to save'}
     </button>
     <p className="fine">A child in two homerooms is refused rather than saved, and the children affected are named, so nobody ends up on two registers.</p>
    </div>}
   </main>
  </div>

  <style jsx>{`
  .page{background:var(--vic-bg,#EBEEF6);min-height:100vh;color:#1E222B}
  .shell{max-width:1000px;margin:auto;padding:22px 28px 60px}
  .back{display:inline-block;margin:10px 0 18px;font-size:14px;color:#44547B;text-decoration:none;font-weight:700}
  .back:hover{text-decoration:underline}
  h1{font-size:38px;letter-spacing:-.04em;margin:0 0 12px;font-weight:850}
  .lede{font-size:17px;line-height:1.65;color:#50586a;max-width:660px;margin:0 0 24px}
  .muted{color:#6d7483;font-size:15px}
  .bad,.good{padding:14px 16px;border-radius:12px;font-size:15px;line-height:1.6;margin:0 0 20px}
  .bad{background:#FBEBEB;border:1px solid #D98C8C;color:#6E1F1F}
  .good{background:#E5F4E4;border:1px solid #7FB07C;color:#1E4A1C}
  .tally{background:#DDE2EC;border-radius:12px;padding:14px 16px;font-size:15px;line-height:1.6;color:#39404F;margin:0 0 26px}
  .grade{margin:0 0 22px;border:1px solid #C2CBDF;border-radius:14px;background:#F9FAFC;padding:18px}
  .ghead{display:flex;align-items:center;justify-content:space-between;gap:14px;margin:0 0 14px;flex-wrap:wrap}
  h2{font-size:21px;margin:0;letter-spacing:-.02em}
  .tag{font-size:13px;font-weight:800;padding:5px 10px;border-radius:7px;white-space:nowrap}
  .tag.set{background:#1F283D;color:#E6EAF5}
  /* No homeroom is marked by a dashed outline as well as its words, never colour alone. */
  .tag.unset{background:transparent;border:1.5px dashed #8894B0;color:#44547B}
  .rows{display:grid;gap:9px}
  .row{display:flex;align-items:center;gap:13px;width:100%;text-align:left;border:1px solid #C2CBDF;background:#fff;border-radius:11px;padding:13px 15px;cursor:pointer;font:inherit;color:inherit}
  .row:hover{border-color:#8894B0}
  .row.on{border-color:#134FD1;border-width:2px;background:#E9F0FC;padding:12px 14px}
  .mark{flex:0 0 24px;height:24px;border-radius:6px;border:1.5px solid #8894B0;display:grid;place-items:center;font-weight:900;font-size:15px;color:#fff}
  .row.on .mark{background:#134FD1;border-color:#134FD1}
  .what{display:flex;flex-direction:column;gap:3px;min-width:0}
  .what strong{font-size:16px;font-weight:750}
  .what small{font-size:13.5px;color:#5f6675}
  .actions{margin-top:28px}
  .save{background:#134FD1;color:#fff;border:0;border-radius:12px;padding:16px 26px;font:inherit;font-weight:750;font-size:16px;cursor:pointer}
  .save:hover:enabled{background:#1042AE}
  .save:disabled{background:#B4BCCB;cursor:default}
  .fine{font-size:13.5px;line-height:1.6;color:#6d7483;margin:12px 0 0;max-width:620px}
  @media(max-width:700px){.shell{padding:16px 16px 48px}h1{font-size:30px}}
  `}</style>
 </div>
}
