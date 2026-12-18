import Head from 'next/head'
import { useEffect, useState } from 'react'
import VICHeader from '../../components/VICHeader'
import { supabase } from '../../lib/supabase'

// Who may see which child.
//
// Leader only, and the one screen in this module where a mistake is serious: linking the wrong
// grown-up to a child shows one family another family's record. So nothing here is bulk-applied
// without the school seeing exactly what it is about to do.

async function api(body) {
 const { data: { session } } = await supabase.auth.getSession()
 if (!session) { window.location.replace('/school-login?next=/school/families'); throw new Error('Please sign in.') }
 const r = await fetch('/api/school/guardians', {
  method: body ? 'POST' : 'GET',
  headers: { Authorization: `Bearer ${session.access_token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
  ...(body ? { body: JSON.stringify(body) } : {}),
 })
 const d = await r.json().catch(() => ({}))
 if (!r.ok) throw new Error(d.error || 'Something went wrong. Please try again.')
 return d
}

export default function Families() {
 const [data, setData] = useState(null)
 const [busy, setBusy] = useState(false)
 const [error, setError] = useState(''), [note, setNote] = useState('')
 const [open, setOpen] = useState(null)
 const [form, setForm] = useState({ email: '', name: '', relationship: '' })
 const [filter, setFilter] = useState('')

 useEffect(() => { api().then(setData).catch(e => setError(e.message)) }, [])

 async function act(body, message) {
  setBusy(true); setError(''); setNote('')
  try {
   const d = await api(body)
   setData(d)
   if (message) setNote(message)
   return d
  } catch (e) { setError(e.message); return null } finally { setBusy(false) }
 }

 const shown = (data?.families || []).filter(f => {
  const q = filter.trim().toLowerCase()
  if (!q) return true
  return f.name.toLowerCase().includes(q) || f.guardians.some(g => g.email.includes(q))
 })

 return <div className="page">
  <Head><title>Families | AskVic</title><meta name="robots" content="noindex" /></Head>
  <div className="shell">
   <VICHeader currentPath="/school/families" />
   <main>
    <a className="back" href="/school">← Back to your school</a>
    <h1>Families</h1>
    <p className="lede">Who may see which child. A grown-up listed here can sign in and see that child’s attendance and weekly grades — nothing else, and no other child.</p>

    {error && <p className="bad" role="alert">{error}</p>}
    {note && <p className="good" role="status">{note}</p>}
    {!data && !error && <p className="muted">Opening the family list…</p>}

    {data && <>
     <div className="tally">
      <strong>{data.summary.children}</strong> children ·
      {' '}{data.summary.withGuardian} with a grown-up linked ·
      {' '}{data.summary.signedIn} who have signed in ·
      {' '}<span className={data.summary.withoutGuardian ? 'warn' : ''}>{data.summary.withoutGuardian} with nobody linked</span>
     </div>

     {data.fromRoster.length > 0 && <section className="card">
      <h2>{data.fromRoster.length} guardian {data.fromRoster.length === 1 ? 'address' : 'addresses'} on the roster, not linked yet</h2>
      <p className="fine">These came in with your roster upload. Linking them lets those families sign in. Nothing is emailed — a family asks for their own link when they want one.</p>
      <ul className="list">{data.fromRoster.slice(0, 12).map(r => <li key={`${r.studentId}-${r.email}`}><strong>{r.name}</strong> — {r.email}</li>)}</ul>
      {data.fromRoster.length > 12 && <p className="fine">…and {data.fromRoster.length - 12} more.</p>}
      <button type="button" className="go" disabled={busy}
       onClick={() => act({ action: 'link_from_roster' }, `Linked ${data.fromRoster.length} ${data.fromRoster.length === 1 ? 'guardian' : 'guardians'} from the roster.`)}>
       Link all {data.fromRoster.length}
      </button>
     </section>}

     <label className="search">Find a child or an address
      <input type="search" value={filter} onChange={e => setFilter(e.target.value)} placeholder="Name or email" />
     </label>

     {shown.map(f => <section className="card" key={f.id}>
      <div className="head">
       <div>
        <h2>{f.name}</h2>
        {f.studentId && <small>ID {f.studentId}</small>}
       </div>
       <button type="button" disabled={busy} onClick={() => { setOpen(open === f.id ? null : f.id); setForm({ email: f.rosterEmail || '', name: '', relationship: '' }) }}>
        {open === f.id ? 'Cancel' : 'Add a grown-up'}
       </button>
      </div>

      {f.guardians.length === 0
       ? <p className="muted">Nobody linked. This family cannot see their child’s record.</p>
       : <ul className="guardians">{f.guardians.map(g => <li key={g.email}>
          <div>
           <strong>{g.name || g.email}</strong>
           {g.name && <small> {g.email}</small>}
           <small>
            {g.relationship ? `${g.relationship} · ` : ''}
            {g.canView ? 'Can see this child' : 'Access withdrawn'}
            {g.linked ? ' · has signed in' : ' · has not signed in yet'}
           </small>
          </div>
          <div className="acts">
           <button type="button" disabled={busy}
            onClick={() => act({ action: 'set_access', studentId: f.id, email: g.email, canView: !g.canView },
             g.canView ? 'Access withdrawn.' : 'Access restored.')}>
            {g.canView ? 'Withdraw access' : 'Restore access'}
           </button>
           <button type="button" className="link" disabled={busy}
            onClick={() => act({ action: 'unlink', studentId: f.id, email: g.email }, 'Link removed.')}>Remove</button>
          </div>
         </li>)}</ul>}

      {open === f.id && <div className="add">
       <label>Email address<input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="parent@example.com" /></label>
       <label>Name (optional)<input type="text" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></label>
       <label>Relationship (optional)
        <select value={form.relationship} onChange={e => setForm({ ...form, relationship: e.target.value })}>
         <option value="">Not recorded</option>
         {data.relationships.map(r => <option key={r} value={r}>{r}</option>)}
        </select>
       </label>
       <button type="button" className="go" disabled={busy || !form.email} onClick={async () => {
        const d = await act({ action: 'link', studentId: f.id, ...form }, 'Grown-up linked.')
        if (d) { setOpen(null); setForm({ email: '', name: '', relationship: '' }) }
       }}>Link to {f.name}</button>
      </div>}
     </section>)}

     <p className="fine">Removing a link here does not remove the child, their record, or the grown-up’s own AskVic account. Withdrawing access keeps the record that this person was once linked, which is usually what a school wants.</p>
    </>}
   </main>
  </div>
  <style jsx>{`
   .page{min-height:100vh;background:var(--vic-bg);color:var(--vic-text-primary);padding:28px 16px 80px}
   .shell{max-width:1000px;margin:auto}
   .back{display:inline-block;margin:8px 0 18px;color:var(--vic-text-secondary)}
   h1{font-size:clamp(30px,4.5vw,44px);margin:0 0 8px}
   h2{font-size:20px;margin:0}
   .lede,.fine,.muted{color:var(--vic-text-secondary);line-height:1.6}
   .fine{font-size:14px}
   .card{background:var(--vic-surface);border:1px solid var(--vic-border-soft);border-radius:14px;padding:18px;margin:14px 0}
   .head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap}
   .head small{color:var(--vic-text-secondary);font-size:13px}
   .tally{background:var(--vic-surface-muted);border-radius:10px;padding:12px 16px;margin:16px 0}
   .warn{font-weight:800}
   .search{display:grid;gap:6px;font-weight:700;font-size:14px;max-width:420px;margin:18px 0}
   input,select{padding:10px;border:1px solid var(--vic-border-soft);border-radius:9px;background:var(--vic-surface);font:inherit;width:100%}
   button{padding:9px 13px;border:1px solid var(--vic-border-soft);border-radius:10px;background:var(--vic-surface-muted);font-weight:700;cursor:pointer;font:inherit;font-size:14px}
   button:disabled{opacity:.5;cursor:default}
   .go{background:var(--vic-primary);color:#fff;border-color:var(--vic-primary)}
   .link{background:none;border:none;text-decoration:underline}
   .list{padding-left:20px;line-height:1.8}
   .guardians{list-style:none;padding:0;margin:12px 0 0;display:grid;gap:10px}
   .guardians li{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;border-top:1px solid var(--vic-border-soft);padding-top:10px}
   .guardians small{display:block;color:var(--vic-text-secondary);font-size:13px}
   .acts{display:flex;gap:8px;align-items:flex-start}
   .add{display:grid;gap:12px;margin-top:14px;padding-top:14px;border-top:1px solid var(--vic-border-soft);max-width:460px}
   .add label{display:grid;gap:6px;font-weight:700;font-size:14px}
   .good{padding:12px 15px;background:var(--vic-success-soft);border-radius:10px}
   p.bad{padding:12px 15px;background:var(--vic-danger-soft);border-radius:10px;color:var(--vic-danger);font-weight:700}
  `}</style>
 </div>
}
