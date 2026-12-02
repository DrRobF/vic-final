import Head from 'next/head'
import { useEffect, useMemo, useState } from 'react'
import VICHeader from '../../components/VICHeader'
import { supabase } from '../../lib/supabase'

// The register.
//
// Built for the two minutes at the start of a day, on whatever device is to hand, by someone
// who is also watching twenty children. So: one tap per child, the common answer first, and
// "Mark the rest present" for the usual case where almost everyone is in.
//
// Every mark carries a letter as well as its colour -- P, A, T, E, O, R. Colour alone would
// be useless to a red-green colourblind reader, and a register is exactly the screen where
// getting it wrong matters.

const MARKS = [
 { key: 'present', letter: 'P', label: 'Present' },
 { key: 'absent', letter: 'A', label: 'Absent' },
 { key: 'tardy', letter: 'T', label: 'Late' },
 { key: 'excused', letter: 'E', label: 'Excused' },
 { key: 'early_out', letter: 'O', label: 'Went home' },
 { key: 'remote', letter: 'R', label: 'At home, working' },
]
const LABEL = Object.fromEntries(MARKS.map(m => [m.key, m.label]))

async function api(path, body) {
 const { data: { session } } = await supabase.auth.getSession()
 if (!session) { window.location.replace('/school-login?next=/school/student-attendance'); throw new Error('Please sign in.') }
 const r = await fetch(path, {
  method: body ? 'POST' : 'GET',
  headers: { Authorization: `Bearer ${session.access_token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
  ...(body ? { body: JSON.stringify(body) } : {}),
 })
 const d = await r.json().catch(() => ({}))
 if (!r.ok) throw new Error(d.error || 'Something went wrong. Please try again.')
 return d
}

const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' })

export default function StudentAttendance() {
 const [day, setDay] = useState(today())
 const [data, setData] = useState(null)
 const [pending, setPending] = useState({})
 const [error, setError] = useState(''), [note, setNote] = useState(''), [busy, setBusy] = useState(false)

 function load(d) {
  setError(''); setNote(''); setPending({}); setData(null)
  api(`/api/school/student-attendance?day=${encodeURIComponent(d)}`).then(setData).catch(e => setError(e.message))
 }
 useEffect(() => { load(day) }, [day])

 // A tap changes the screen at once and is saved on Save, so a teacher is never waiting on
 // the network between children.
 function mark(id, status) {
  setNote('')
  setPending(p => ({ ...p, [id]: p[id] === status ? '' : status }))
 }
 function statusOf(child) {
  return Object.prototype.hasOwnProperty.call(pending, child.id) ? pending[child.id] : (child.status || '')
 }
 function restPresent(group) {
  setNote('')
  // Reads the pending map handed to the updater, not the one from this render's closure:
  // two quick taps would otherwise compute from a stale map and drop a mark.
  setPending(p => {
   const next = { ...p }
   for (const c of group.children) {
    const cur = Object.prototype.hasOwnProperty.call(p, c.id) ? p[c.id] : (c.status || '')
    if (!cur) next[c.id] = 'present'
   }
   return next
  })
 }

 const changes = useMemo(() => {
  if (!data) return []
  const byId = new Map(data.groups.flatMap(g => g.children).map(c => [c.id, c]))
  return Object.entries(pending)
   .filter(([id, status]) => (byId.get(Number(id))?.status || '') !== status)
   .map(([id, status]) => ({ studentId: Number(id), status }))
 }, [data, pending])

 async function save() {
  setBusy(true); setError(''); setNote('')
  try {
   const d = await api('/api/school/student-attendance', { day, marks: changes })
   setData(d); setPending({})
   setNote(`Saved. ${d.summary.notTaken === 0 ? 'Every child on this register is marked.' : `${d.summary.notTaken} still unmarked.`}`)
  } catch (e) { setError(e.message) } finally { setBusy(false) }
 }

 const s = data?.summary
 const isToday = day === today()

 return <div className="page">
  <Head><title>Register | AskVic</title><meta name="robots" content="noindex" /></Head>
  <div className="shell">
   <VICHeader currentPath="/school/student-attendance" />
   <main>
    <a className="back" href="/school">← Back to your school</a>
    <div className="top">
     <div>
      <h1>{isToday ? "Today's register" : 'Register'}</h1>
      {data && <p className="lede">{data.scope === 'school' ? 'You can mark any child in the school.' : 'Your homeroom.'}</p>}
     </div>
     <label className="pick">Day
      <input type="date" value={day} max={today()} onChange={e => e.target.value && setDay(e.target.value)} />
     </label>
    </div>

    {error && <p className="bad" role="alert">{error}</p>}
    {note && <p className="good" role="status">{note}</p>}
    {!data && !error && <p className="muted">Opening the register…</p>}

    {s && <div className="tally">
     <strong>{s.children}</strong> children ·
     {' '}{s.present} present · {s.absent} absent{s.other ? ` · ${s.other} other` : ''}
     {s.notTaken > 0
      ? <> · <span className="untaken">{s.notTaken} not yet marked</span></>
      : <> · <span className="done">all marked</span></>}
    </div>}

    {data?.groups.map(g => {
     const left = g.children.filter(c => !statusOf(c)).length
     return <section key={g.classId} className="group">
      <div className="ghead">
       <div><h2>{g.name}</h2><small>{g.teacher} · {g.grade}</small></div>
       {left > 0 && <button type="button" className="rest" onClick={() => restPresent(g)}>Mark the other {left} present</button>}
      </div>
      <ul className="kids">
       {g.children.map(c => {
        const cur = statusOf(c)
        return <li key={c.id} className={cur ? 'kid' : 'kid untouched'}>
         <div className="who">
          <strong>{c.name}</strong>
          <small>{cur ? LABEL[cur] : 'Not marked'}{c.markedBy && !Object.prototype.hasOwnProperty.call(pending, c.id) ? ` · ${c.markedBy}` : ''}</small>
         </div>
         <div className="marks" role="group" aria-label={`Mark ${c.name}`}>
          {MARKS.map(m => <button
           key={m.key} type="button"
           className={cur === m.key ? 'm on' : 'm'}
           onClick={() => mark(c.id, m.key)}
           aria-pressed={cur === m.key}
           title={m.label}
          ><span aria-hidden="true">{m.letter}</span><span className="sr">{m.label}</span></button>)}
         </div>
        </li>
       })}
      </ul>
     </section>
    })}

    {data && <div className="actions">
     <button type="button" className="save" onClick={save} disabled={busy || !changes.length}>
      {busy ? 'Saving…' : changes.length ? `Save ${changes.length} ${changes.length === 1 ? 'mark' : 'marks'}` : 'Nothing to save'}
     </button>
     <p className="fine">A child left unmarked stays unmarked — AskVic never decides a child was absent because nobody said otherwise. Tap a mark again to clear it.</p>
    </div>}
   </main>
  </div>

  <style jsx>{`
  .page{background:var(--vic-bg,#EBEEF6);min-height:100vh;color:#1E222B}
  .shell{max-width:1000px;margin:auto;padding:22px 28px 70px}
  .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
  .back{display:inline-block;margin:10px 0 18px;font-size:14px;color:#44547B;text-decoration:none;font-weight:700}
  .back:hover{text-decoration:underline}
  .top{display:flex;align-items:flex-end;justify-content:space-between;gap:20px;flex-wrap:wrap;margin-bottom:22px}
  h1{font-size:38px;letter-spacing:-.04em;margin:0;font-weight:850}
  .lede{font-size:16px;color:#50586a;margin:8px 0 0}
  .pick{display:flex;flex-direction:column;gap:6px;font-size:13px;font-weight:800;letter-spacing:.06em;color:#44547B}
  .pick input{font:inherit;font-weight:400;font-size:15px;padding:10px 12px;border:1px solid #8894B0;border-radius:10px;background:#fff;color:#1E222B}
  .muted{color:#6d7483;font-size:15px}
  .bad,.good{padding:14px 16px;border-radius:12px;font-size:15px;line-height:1.6;margin:0 0 20px}
  .bad{background:#FBEBEB;border:1px solid #D98C8C;color:#6E1F1F}
  .good{background:#E5F4E4;border:1px solid #7FB07C;color:#1E4A1C}
  .tally{background:#DDE2EC;border-radius:12px;padding:13px 16px;font-size:15px;color:#39404F;margin:0 0 24px}
  .untaken{font-weight:800;text-decoration:underline;text-decoration-style:dotted}
  .done{font-weight:800}
  .group{margin:0 0 20px;border:1px solid #C2CBDF;border-radius:14px;background:#F9FAFC;padding:16px}
  .ghead{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;margin:0 0 12px}
  h2{font-size:20px;margin:0;letter-spacing:-.02em}
  .ghead small{font-size:13.5px;color:#5f6675}
  .rest{font:inherit;font-size:14px;font-weight:750;border:1px solid #134FD1;color:#134FD1;background:#fff;border-radius:10px;padding:9px 14px;cursor:pointer}
  .rest:hover{background:#E9F0FC}
  .kids{list-style:none;margin:0;padding:0;display:grid;gap:7px}
  .kid{display:flex;align-items:center;justify-content:space-between;gap:14px;background:#fff;border:1px solid #C2CBDF;border-radius:11px;padding:10px 13px;flex-wrap:wrap}
  /* Unmarked children carry a dashed edge, not a colour: the staff board already uses this
     for "no check-in" and it reads the same to a colourblind eye. */
  .kid.untouched{border-style:dashed;border-color:#8894B0;background:#FDFDFE}
  .who{display:flex;flex-direction:column;gap:2px;min-width:160px}
  .who strong{font-size:16px;font-weight:750}
  .who small{font-size:13px;color:#5f6675}
  .marks{display:flex;gap:6px;flex-wrap:wrap}
  .m{width:40px;height:40px;border-radius:9px;border:1.5px solid #B4BCCB;background:#fff;font:inherit;font-weight:850;font-size:15px;color:#44547B;cursor:pointer}
  .m:hover{border-color:#44547B}
  .m.on{background:#134FD1;border-color:#134FD1;color:#fff}
  .actions{margin-top:26px}
  .save{background:#134FD1;color:#fff;border:0;border-radius:12px;padding:16px 26px;font:inherit;font-weight:750;font-size:16px;cursor:pointer}
  .save:hover:enabled{background:#1042AE}
  .save:disabled{background:#B4BCCB;cursor:default}
  .fine{font-size:13.5px;line-height:1.6;color:#6d7483;margin:12px 0 0;max-width:640px}
  @media(max-width:700px){
   .shell{padding:16px 14px 56px}
   h1{font-size:29px}
   .kid{align-items:flex-start}
   .m{width:44px;height:44px}
  }
  `}</style>
 </div>
}
