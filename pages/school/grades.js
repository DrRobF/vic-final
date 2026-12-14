import Head from 'next/head'
import { useEffect, useMemo, useState } from 'react'
import VICHeader from '../../components/VICHeader'
import { supabase } from '../../lib/supabase'
import { SUBJECT_LABELS, addWeeks } from '../../lib/weekly-grades.mjs'

// The weekly gradebook.
//
// One number a week per child per subject, which is what a principal actually looks at to find
// children who are slipping. Built for a teacher doing it on a Friday afternoon: tab moves along a
// row, nothing is saved until Save is pressed, and an empty box means "not entered yet" rather than
// a zero.
//
// Nothing here uses colour on its own to say anything. A score that needs attention is marked with
// the word "low" as well as its styling, and a saved cell says "saved" -- a red-green colourblind
// reader gets the same screen as everyone else.

async function api(path, body) {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) { window.location.replace('/school-login?next=/school/grades'); throw new Error('Please sign in.') }
  const response = await fetch(path, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${session.access_token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  })
  const payload = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(payload.error || 'Something went wrong. Please try again.')
  return payload
}

const weekLabel = (week) => {
  if (!week) return ''
  const start = new Date(`${week}T12:00:00Z`)
  const end = new Date(`${week}T12:00:00Z`)
  end.setUTCDate(end.getUTCDate() + 4)
  const show = (date) => date.toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric' })
  return `${show(start)} – ${show(end)}`
}

export default function WeeklyGrades() {
  const [week, setWeek] = useState('')
  const [data, setData] = useState(null)
  const [pending, setPending] = useState({})
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [note, setNote] = useState('')

  async function load(nextWeek) {
    setBusy(true); setError('')
    try {
      const payload = await api(`/api/school/weekly-grades${nextWeek ? `?week=${nextWeek}` : ''}`)
      setData(payload); setWeek(payload.week); setPending({})
    } catch (loadError) { setError(loadError.message) }
    finally { setBusy(false) }
  }

  useEffect(() => { load() }, [])

  const changes = useMemo(() => Object.entries(pending).map(([key, value]) => {
    const [studentId, subject] = key.split('|')
    return { studentId: Number(studentId), subject, ...value }
  }), [pending])

  function setCell(studentId, subject, value) {
    setPending((current) => ({ ...current, [`${studentId}|${subject}`]: value }))
    setNote('')
  }

  function cellValue(child, subject) {
    const key = `${child.id}|${subject}`
    if (key in pending) return pending[key]
    const saved = child.grades[subject]
    if (!saved) return { score: '' }
    return saved.notGraded ? { notGraded: true } : { score: saved.score ?? '' }
  }

  async function save() {
    if (!changes.length || busy) return
    setBusy(true); setError(''); setNote('')
    try {
      const payload = await api('/api/school/weekly-grades', { week, marks: changes })
      setData(payload); setPending({})
      setNote(`Saved. ${payload.summary.done} of ${payload.summary.expected} grades are in for this week.`)
    } catch (saveError) { setError(saveError.message) }
    finally { setBusy(false) }
  }

  async function setSubjects(classId, subjects) {
    setBusy(true); setError('')
    try {
      const payload = await api('/api/school/weekly-grades', { week, action: 'subjects', classId, subjects })
      setData(payload); setPending({})
    } catch (subjectError) { setError(subjectError.message) }
    finally { setBusy(false) }
  }

  if (!data && !error) return <main className="shell"><VICHeader currentPath="/school/grades" /><p role="status">Opening the gradebook…</p><style jsx>{`.shell{padding:48px;font:16px system-ui}`}</style></main>

  return <main className="page"><Head><title>Weekly Gradebook | AskVic</title></Head>
    <div className="shell">
      <VICHeader currentPath="/school/grades" />
      <header>
        <p className="eyebrow">{data?.school?.name || 'School'} · Weekly gradebook</p>
        <h1>One number a week</h1>
        <p className="lede">A score out of 100 per child per subject. Leave a box empty if it is not entered yet — empty is not a zero. Mark a child “not graded” for a week they could not be assessed.</p>
      </header>

      {error && <p className="error" role="alert">{error}</p>}

      {data && <>
        <section className="card weekbar">
          <div className="weekmove">
            <button type="button" onClick={() => load(addWeeks(week, -1))} disabled={busy}>← Previous week</button>
            <strong>{weekLabel(week)}</strong>
            <button type="button" onClick={() => load(addWeeks(week, 1))} disabled={busy || week >= data.thisWeek}>Next week →</button>
            {week !== data.thisWeek && <button type="button" onClick={() => load(data.thisWeek)} disabled={busy}>Back to this week</button>}
          </div>
          <div className="counts">
            <span><strong>{data.summary.children}</strong> children</span>
            <span><strong>{data.summary.done}</strong> of {data.summary.expected} entered</span>
            <span>{data.summary.missing} still to go</span>
          </div>
        </section>

        {changes.length > 0 && <div className="savebar"><span>{changes.length} change{changes.length === 1 ? '' : 's'} not saved yet.</span><button className="primary" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save this week'}</button></div>}
        {note && <p className="note" role="status">{note}</p>}

        {data.groups.map((group) => <section className="card" key={group.classId}>
          <div className="classhead">
            <div>
              <h2>{group.name}</h2>
              <p className="meta">{group.grade} · {group.teacher} · <strong>{group.progress.done} of {group.progress.expected}</strong> entered{group.progress.complete ? ' · complete' : ''}</p>
            </div>
          </div>

          {data.canSetSubjects && <fieldset className="subjects">
            <legend>Graded on{group.usingDefaultSubjects ? ' (every subject)' : ''}</legend>
            {data.allSubjects.map((subject) => <label key={subject}>
              <input
                type="checkbox"
                checked={group.subjects.includes(subject)}
                disabled={busy}
                onChange={(event) => {
                  const next = event.target.checked
                    ? [...group.subjects, subject]
                    : group.subjects.filter((item) => item !== subject)
                  if (!next.length) { setError('A class has to be graded on at least one subject.'); return }
                  setSubjects(group.classId, next)
                }}
              />{SUBJECT_LABELS[subject] || subject}
            </label>)}
          </fieldset>}

          <div className="tableWrap">
            <table>
              <thead><tr><th scope="col">Child</th>{group.subjects.map((subject) => <th scope="col" key={subject}>{SUBJECT_LABELS[subject] || subject}</th>)}</tr></thead>
              <tbody>
                {group.children.map((child) => <tr key={child.id}>
                  <th scope="row">{child.name}{child.studentId && <small>ID {child.studentId}</small>}</th>
                  {group.subjects.map((subject) => {
                    const value = cellValue(child, subject)
                    const saved = child.grades[subject]
                    const low = typeof saved?.score === 'number' && saved.score < 70
                    return <td key={subject}>
                      {value.notGraded
                        ? <div className="ng"><span>Not graded</span><button type="button" disabled={busy} onClick={() => setCell(child.id, subject, { score: '' })}>Undo</button></div>
                        : <div className="cell">
                            <input
                              type="number" min="0" max="100" step="0.01" inputMode="decimal"
                              aria-label={`${SUBJECT_LABELS[subject] || subject} for ${child.name}`}
                              value={value.score ?? ''}
                              disabled={busy}
                              onChange={(event) => setCell(child.id, subject, { score: event.target.value })}
                            />
                            <button type="button" className="ngset" disabled={busy} title="Mark this week not graded" onClick={() => setCell(child.id, subject, { notGraded: true })}>n/g</button>
                          </div>}
                      {low && <small className="low">low</small>}
                      {saved?.by && !low && <small className="by">saved</small>}
                    </td>
                  })}
                </tr>)}
              </tbody>
            </table>
          </div>
        </section>)}

        {data.slipping.length > 0 && <section className="card">
          <h2>Worth a look this week</h2>
          <p className="meta">Children with a score under 70 in the week shown. This is a prompt to go and ask, not a judgement.</p>
          <ul className="slip">{data.slipping.map((child) => <li key={child.id}><strong>{child.name}</strong> — {child.subjects.map((subject) => SUBJECT_LABELS[subject] || subject).join(', ')} <span>(lowest {child.lowest})</span></li>)}</ul>
        </section>}

        {changes.length > 0 && <div className="savebar"><span>{changes.length} change{changes.length === 1 ? '' : 's'} not saved yet.</span><button className="primary" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save this week'}</button></div>}
      </>}
    </div>
    <style jsx>{`
      .page{min-height:100vh;background:var(--vic-bg);color:var(--vic-text-primary);padding:28px 16px 80px}
      .shell{max-width:1180px;margin:auto}
      header{padding:40px 4px 12px}
      h1{font-size:clamp(32px,5vw,50px);margin:4px 0 10px}
      .eyebrow{text-transform:uppercase;letter-spacing:.12em;font-weight:800;color:var(--vic-primary);font-size:13px}
      .lede,.meta{color:var(--vic-text-secondary);line-height:1.55}
      .card{background:var(--vic-surface);border:1px solid var(--vic-border-soft);border-radius:16px;padding:22px;margin:16px 0;box-shadow:var(--vic-shadow-raised)}
      h2{margin:0 0 4px;font-size:22px}
      .weekbar{display:flex;flex-wrap:wrap;gap:18px;justify-content:space-between;align-items:center}
      .weekmove{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
      .counts{display:flex;gap:10px;flex-wrap:wrap}
      .counts span{background:var(--vic-surface-muted);border-radius:20px;padding:7px 13px}
      button{padding:10px 14px;border:1px solid var(--vic-border-soft);border-radius:10px;background:var(--vic-surface-muted);font-weight:700;cursor:pointer;font:inherit}
      button:disabled{opacity:.5;cursor:default}
      .primary{background:var(--vic-primary);color:#fff}
      .savebar{position:sticky;bottom:0;display:flex;gap:16px;align-items:center;justify-content:space-between;flex-wrap:wrap;background:var(--vic-surface);border:1px solid var(--vic-border-soft);border-radius:14px;padding:14px 18px;margin:16px 0;box-shadow:var(--vic-shadow-raised);z-index:5}
      .subjects{border:1px solid var(--vic-border-soft);border-radius:12px;padding:12px 14px;margin:12px 0;display:flex;flex-wrap:wrap;gap:16px}
      .subjects legend{font-weight:700;padding:0 6px}
      .subjects label{display:flex;align-items:center;gap:7px;font-weight:600}
      .tableWrap{overflow:auto}
      table{width:100%;border-collapse:collapse;font-size:15px;margin-top:8px}
      th,td{text-align:left;padding:9px 10px;border-bottom:1px solid var(--vic-border-soft);vertical-align:middle}
      thead th{font-size:13px;text-transform:uppercase;letter-spacing:.06em;color:var(--vic-text-secondary)}
      tbody th{font-weight:700;white-space:nowrap}
      tbody th small{display:block;font-weight:400;font-size:12px;color:var(--vic-text-secondary)}
      .cell{display:flex;gap:6px;align-items:center}
      .cell input{width:84px;padding:9px;border:1px solid var(--vic-border-soft);border-radius:9px;background:var(--vic-surface);font:inherit}
      .ngset{padding:7px 9px;font-size:13px}
      .ng{display:flex;gap:8px;align-items:center;font-size:14px;color:var(--vic-text-secondary)}
      .ng button{padding:6px 9px;font-size:13px}
      td small{display:block;margin-top:4px;font-size:12px}
      .low{font-weight:800;color:var(--vic-danger)}
      .by{color:var(--vic-text-secondary)}
      .slip{padding-left:20px;line-height:1.8}
      .slip span{color:var(--vic-text-secondary)}
      .note{padding:13px 16px;background:var(--vic-success-soft);border-radius:10px}
      .error{padding:13px 16px;background:var(--vic-danger-soft);border-radius:10px;color:var(--vic-danger);font-weight:700}
      @media(max-width:700px){.cell input{width:72px}}
    `}</style>
  </main>
}
