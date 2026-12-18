import Head from 'next/head'
import { useEffect, useState } from 'react'
import VICHeader from '../../components/VICHeader'
import { supabase } from '../../lib/supabase'
import { BASELINE_COLUMNS } from '../../lib/attendance-setup.mjs'

// Attendance setup.
//
// Three settings that decide what every absence number in the school means, so this is a leader
// screen rather than something a teacher meets on their register.
//
// The history section is the one that makes a mid-year buyer possible. A school that signs up in
// January has months of absences in whatever it used before; without carrying those in, AskVic
// would tell them every child has perfect attendance -- not a gap, a confident wrong answer about
// the exact children who need attention.

async function api(body) {
 const { data: { session } } = await supabase.auth.getSession()
 if (!session) { window.location.replace('/school-login?next=/school/attendance-setup'); throw new Error('Please sign in.') }
 const r = await fetch('/api/school/attendance-setup', {
  method: body ? 'POST' : 'GET',
  headers: { Authorization: `Bearer ${session.access_token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
  ...(body ? { body: JSON.stringify(body) } : {}),
 })
 const d = await r.json().catch(() => ({}))
 if (!r.ok) throw new Error(d.error || 'Something went wrong. Please try again.')
 return d
}

// Small CSV reader: handles quoted cells, which matter because a closure reason or a school name
// can contain a comma.
function parseCsv(text) {
 const rows = []
 let row = [], cell = '', quoted = false
 for (let i = 0; i < text.length; i += 1) {
  const ch = text[i]
  if (quoted) {
   if (ch === '"' && text[i + 1] === '"') { cell += '"'; i += 1 }
   else if (ch === '"') quoted = false
   else cell += ch
  } else if (ch === '"') quoted = true
  else if (ch === ',') { row.push(cell); cell = '' }
  else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = '' }
  else if (ch !== '\r') cell += ch
 }
 if (cell || row.length) { row.push(cell); rows.push(row) }
 const [head, ...body] = rows.filter(r => r.some(c => String(c).trim()))
 if (!head) return []
 const keys = head.map(h => String(h).trim())
 return body.map(r => Object.fromEntries(keys.map((k, i) => [k, r[i] ?? ''])))
}

export default function AttendanceSetup() {
 const [data, setData] = useState(null)
 const [busy, setBusy] = useState(false)
 const [error, setError] = useState(''), [note, setNote] = useState('')
 const [closureDay, setClosureDay] = useState(''), [closureReason, setClosureReason] = useState('')
 const [monitorDay, setMonitorDay] = useState(''), [monitorLabel, setMonitorLabel] = useState('')
 const [pasted, setPasted] = useState(''), [source, setSource] = useState('')

 function load() {
  setError('')
  api().then(setData).catch(e => setError(e.message))
 }
 useEffect(() => { load() }, [])

 async function act(body, message) {
  setBusy(true); setError(''); setNote('')
  try {
   const d = await api(body)
   setData(d)
   if (message) setNote(message)
   return d
  } catch (e) { setError(e.message); return null } finally { setBusy(false) }
 }

 const rowsFromPaste = () => {
  const rows = parseCsv(pasted)
  if (!rows.length) { setError('Paste the rows including their header line.'); return null }
  return rows
 }

 async function previewBaselines() {
  const rows = rowsFromPaste()
  if (rows) await act({ action: 'preview_baselines', rows }, '')
 }
 async function saveBaselines() {
  const rows = rowsFromPaste()
  if (!rows) return
  const d = await act({ action: 'save_baselines', rows, source }, '')
  if (d) { setNote(`Saved history for ${d.preview.summary.ready} ${d.preview.summary.ready === 1 ? 'child' : 'children'}.`); setPasted('') }
 }

 const preview = data?.preview

 return <div className="page">
  <Head><title>Attendance setup | AskVic</title><meta name="robots" content="noindex" /></Head>
  <div className="shell">
   <VICHeader currentPath="/school/attendance-setup" />
   <main>
    <a className="back" href="/school/student-attendance">← Back to the register</a>
    <h1>Attendance setup</h1>
    <p className="lede">Three settings that decide what every absence number in {data?.school?.name || 'your school'} means.</p>

    {error && <p className="bad" role="alert">{error}</p>}
    {note && <p className="good" role="status">{note}</p>}
    {!data && !error && <p className="muted">Opening setup…</p>}

    {data && <>
     <section className="card">
      <h2>Days school was closed</h2>
      <p className="fine">Weekends are already understood. Add holidays, teacher days and anything unplanned, so a snow day does not read as {data.childCount} absences.</p>
      <div className="row">
       <label>Date<input type="date" value={closureDay} max={data.today} onChange={e => setClosureDay(e.target.value)} /></label>
       <label className="grow">Reason (optional)<input type="text" value={closureReason} placeholder="Winter break" onChange={e => setClosureReason(e.target.value)} /></label>
       <button type="button" disabled={busy || !closureDay} onClick={async () => {
        const d = await act({ action: 'add_closure', day: closureDay, reason: closureReason }, 'Closure added.')
        if (d) { setClosureDay(''); setClosureReason('') }
       }}>Add closure</button>
      </div>
      {data.closures.length === 0
       ? <p className="muted">No closures added yet.</p>
       : <ul className="list">{data.closures.map(c => <li key={c.day}>
          <strong>{c.day}</strong>{c.reason ? ` — ${c.reason}` : ''}
          <button type="button" className="link" disabled={busy} onClick={() => act({ action: 'remove_closure', day: c.day }, 'Closure removed.')}>Remove</button>
         </li>)}</ul>}
     </section>

     <section className="card">
      <h2>Count absences from</h2>
      <p className="fine">
       The 3, 5 and 10-day lines count from this date. Move it after an intervention or at the start of a semester and everyone begins again from zero —
       otherwise the 10-day mark fires once in February and tells you nothing for the rest of the year. Year totals are not affected.
      </p>
      <p>{data.monitoringStart
       ? <>Currently counting from <strong>{data.monitoringStart}</strong>.</>
       : <>Currently counting from <strong>the start of the records</strong>, which is the default and needs no setup.</>}</p>
      <div className="row">
       <label>Start counting<input type="date" value={monitorDay} max={data.today} onChange={e => setMonitorDay(e.target.value)} /></label>
       <label className="grow">Name it (optional)<input type="text" value={monitorLabel} placeholder="Spring semester" onChange={e => setMonitorLabel(e.target.value)} /></label>
       <button type="button" disabled={busy || !monitorDay} onClick={async () => {
        const d = await act({ action: 'set_monitoring', startsOn: monitorDay, label: monitorLabel }, 'Counting period set.')
        if (d) { setMonitorDay(''); setMonitorLabel('') }
       }}>Set period</button>
      </div>
      {data.monitoring.length > 1 && <ul className="list">{data.monitoring.slice(1).map(m => <li key={m.starts_on}>
       <strong>{m.starts_on}</strong>{m.label ? ` — ${m.label}` : ''} <span className="muted">(earlier period)</span>
       <button type="button" className="link" disabled={busy} onClick={() => act({ action: 'remove_monitoring', startsOn: m.starts_on }, 'Period removed.')}>Remove</button>
      </li>)}</ul>}
     </section>

     <section className="card">
      <h2>Absences from before AskVic</h2>
      <p className="fine">
       If your school started using AskVic part way through the year, paste what your previous system said. Without this, AskVic shows every child as having perfect attendance —
       which is worse than showing nothing, because it is confidently wrong about the children who need the most attention.
      </p>
      <p className="fine">
       Columns: <strong>{BASELINE_COLUMNS.join(', ')}</strong>. Match children by their Student ID or their VIC Username — never by name, because two children can share one.
       <br/><strong>Leave Prior Unexcused blank</strong> if your export does not split them. AskVic will say the split is not known rather than record nought unexcused, which would be a claim you never made.
       <br/><strong>Absences Through</strong> is the last day the total covers. Marks taken in AskVic after that date are added on top; marks on or before it are ignored, so nothing is counted twice.
      </p>
      <label className="grow">Paste the rows, including the header line
       <textarea rows={7} value={pasted} onChange={e => setPasted(e.target.value)} placeholder={`${BASELINE_COLUMNS.join(',')}\n1042,9,4,2026-12-05`} />
      </label>
      <div className="row">
       <label className="grow">Where it came from (optional)<input type="text" value={source} placeholder="PowerSchool export, Dec 2026" onChange={e => setSource(e.target.value)} /></label>
       <button type="button" disabled={busy || !pasted.trim()} onClick={previewBaselines}>Check it</button>
       <button type="button" className="go" disabled={busy || !preview || preview.summary.ready === 0} onClick={saveBaselines}>
        {preview ? `Save ${preview.summary.ready} ${preview.summary.ready === 1 ? 'child' : 'children'}` : 'Save'}
       </button>
      </div>

      {preview && <>
       <p className="tally">
        <strong>{preview.summary.total} rows</strong> · {preview.summary.ready} ready · {preview.summary.skipped} skipped
        {preview.summary.splitUnknown > 0 ? ` · ${preview.summary.splitUnknown} with the excused split not known` : ''}
       </p>
       <div className="tableWrap"><table>
        <thead><tr><th>Row</th><th>Matched to</th><th>Absences</th><th>Unexcused</th><th>Through</th><th>Check</th></tr></thead>
        <tbody>{preview.rows.map(r => <tr key={r.rowNumber}>
         <td>{r.rowNumber}</td>
         <td>{r.name || <span className="muted">{r.key || '—'}</span>}</td>
         <td>{r.valid ? r.priorAbsences : '—'}</td>
         <td>{r.valid ? (r.classificationKnown ? r.priorUnexcused : <span className="muted">not known</span>) : '—'}</td>
         <td>{r.coverageThrough || '—'}</td>
         <td className={r.valid ? 'ok' : 'bad'}>{r.valid ? 'Ready' : r.errors.join(' ')}</td>
        </tr>)}</tbody>
       </table></div>
      </>}

      <h3>History already carried in</h3>
      {data.baselines.length === 0
       ? <p className="muted">None yet.</p>
       : <div className="tableWrap"><table>
          <thead><tr><th>Child</th><th>Absences</th><th>Unexcused</th><th>Covers through</th><th>Source</th><th></th></tr></thead>
          <tbody>{data.baselines.map(b => <tr key={b.studentId}>
           <td>{b.name}</td>
           <td>{b.priorAbsences}</td>
           <td>{b.classificationKnown ? b.priorUnexcused : <span className="muted">not known</span>}</td>
           <td>{b.coverageThrough}</td>
           <td className="muted">{b.source || '—'}</td>
           <td><button type="button" className="link" disabled={busy} onClick={() => act({ action: 'remove_baseline', studentId: b.studentId }, 'History removed for that child.')}>Remove</button></td>
          </tr>)}</tbody>
         </table></div>}
      <p className="fine">Removing history here clears only the imported totals. Marks taken in AskVic are untouched.</p>
     </section>
    </>}
   </main>
  </div>
  <style jsx>{`
   .page{min-height:100vh;background:var(--vic-bg);color:var(--vic-text-primary);padding:28px 16px 80px}
   .shell{max-width:1080px;margin:auto}
   .back{display:inline-block;margin:8px 0 18px;color:var(--vic-text-secondary)}
   h1{font-size:clamp(30px,4.5vw,46px);margin:0 0 8px}
   h2{font-size:22px;margin:0 0 6px}
   h3{font-size:17px;margin:22px 0 6px}
   .lede,.fine,.muted{color:var(--vic-text-secondary);line-height:1.6}
   .fine{font-size:14px}
   .card{background:var(--vic-surface);border:1px solid var(--vic-border-soft);border-radius:16px;padding:22px;margin:16px 0;box-shadow:var(--vic-shadow-raised)}
   .row{display:flex;gap:12px;flex-wrap:wrap;align-items:flex-end;margin:14px 0}
   label{display:grid;gap:6px;font-weight:700;font-size:14px}
   .grow{flex:1;min-width:220px}
   input,textarea{padding:10px;border:1px solid var(--vic-border-soft);border-radius:9px;background:var(--vic-surface);font:inherit;width:100%}
   textarea{font-family:ui-monospace,monospace;font-size:13px}
   button{padding:10px 14px;border:1px solid var(--vic-border-soft);border-radius:10px;background:var(--vic-surface-muted);font-weight:700;cursor:pointer;font:inherit}
   button:disabled{opacity:.5;cursor:default}
   .go{background:var(--vic-primary);color:#fff;border-color:var(--vic-primary)}
   .link{background:none;border:none;padding:0 0 0 10px;text-decoration:underline;font-weight:600;font-size:14px}
   .list{padding-left:20px;line-height:1.9;margin:10px 0 0}
   .tally{background:var(--vic-surface-muted);border-radius:10px;padding:10px 14px;margin:14px 0}
   .tableWrap{overflow:auto}
   table{width:100%;border-collapse:collapse;font-size:14px;margin-top:8px}
   th,td{text-align:left;padding:8px 10px;border-bottom:1px solid var(--vic-border-soft)}
   thead th{font-size:12px;text-transform:uppercase;letter-spacing:.06em;color:var(--vic-text-secondary)}
   .ok{font-weight:700}
   .bad{color:var(--vic-danger);font-weight:700}
   .good{padding:12px 15px;background:var(--vic-success-soft);border-radius:10px}
   p.bad{padding:12px 15px;background:var(--vic-danger-soft);border-radius:10px}
  `}</style>
 </div>
}
