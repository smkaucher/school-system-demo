import { useState, useRef, useEffect, Fragment } from 'react'
import { useDB, getDB } from '../lib/store.js'
import { lang, tr } from '../i18n/index.js'
import { publicContext, userContext } from '../lib/chatContext.js'
import { runQuery, isStaff, unverifiedIds } from '../lib/chatData.js'
import { exportCSV } from '../lib/utils.js'
import { Robot } from './Robot.jsx'

const URL = import.meta.env.VITE_CHAT_URL || `http://${globalThis.location?.hostname || 'localhost'}:8787`

/* AI যতবার তথ্য চায়, ব্রাউজার ভূমিকা মিলিয়ে খুঁজে দেয়; শেষে উত্তর আর পুরো তালিকা ফেরত আসে */
async function converse(user, chat) {
  const db = getDB()
  const mode = !user ? 'public' : isStaff(user.role) ? 'staff' : 'private'
  const context = user ? userContext(db, user) : publicContext(db)
  const messages = chat.map(({ role, content }) => ({ role, content }))
  const steps = []
  let table
  for (let round = 0; round < 6; round++) {
    const res = await fetch(URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(75000), body: JSON.stringify({ mode, context, messages, steps, lang }) })
    const data = await res.json()
    if (data.answer) {
      const bad = mode === 'staff' && unverifiedIds(data.answer, JSON.stringify([context, messages, steps])).length
      return { role: 'assistant', content: bad ? tr('উত্তরটি ডাটার সাথে মেলেনি, তাই দেখানো হলো না। প্রশ্নটি আরেকবার বা আরও নির্দিষ্ট করে করুন।') : data.answer, table }
    }
    if (!data.calls?.length || mode !== 'staff') throw new Error(data.error)
    const calls = data.calls.slice(0, 4)
    steps.push({ role: 'assistant', calls })
    for (const c of calls) {
      const { info, rows } = runQuery(db, user.role, c.args)
      if (rows.length > 5) table = { name: c.args.dataset, rows }
      steps.push({ role: 'tool', tool_call_id: c.id, content: JSON.stringify(info) })
    }
  }
  throw new Error('too many steps')
}

/* মডেল যত নামই বলুক, পুরো তালিকা এখানে দেখা ও নামানো যায় */
function FullList({ table: { name, rows } }) {
  const cols = Object.keys(rows[0])
  return (
    <details className="msg list">
      <summary>পুরো তালিকা ({rows.length})</summary>
      <button type="button" className="link" onClick={() => exportCSV(name + '.csv', cols.map((c) => ({ key: c, label: c })), rows)}>CSV নামান</button>
      <div><table><thead><tr>{cols.map((c) => <th key={c}>{c}</th>)}</tr></thead>
        <tbody>{rows.slice(0, 200).map((r, i) => <tr key={i}>{cols.map((c) => <td key={c}>{String(r[c] ?? '')}</td>)}</tr>)}</tbody></table></div>
      {rows.length > 200 && <p>প্রথম ২০০টি দেখানো হলো। সবগুলো CSV ফাইলে আছে।</p>}
    </details>
  )
}

/* user না দিলে পাবলিক বট; দিলে শুধু ওই ব্যবহারকারীর নিজের তথ্য */
export function ChatBot({ user }) {
  const db = useDB()
  const staff = user && isStaff(user.role)
  const [open, setOpen] = useState(false)
  const [log, setLog] = useState([])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const end = useRef()
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }) }, [log, busy, open])

  const ask = async (q) => {
    if (!q.trim() || busy) return
    const messages = [...log.filter((m) => !m.failed && m.role !== 'error'), { role: 'user', content: q.trim() }]
    setLog(messages); setText(''); setBusy(true)
    try {
      setLog([...messages, await converse(user, messages)])
    } catch {
      setLog([...messages.slice(0, -1), { role: 'user', content: q.trim(), failed: true }, { role: 'error', content: 'এখন উত্তর দেওয়া যাচ্ছে না। চ্যাট সার্ভার চালু আছে কিনা দেখুন।', failed: true }])
    }
    setBusy(false)
  }
  const ideas = !user ? ['ভর্তি কীভাবে করব?', 'স্কুলে কোন কোন শ্রেণি আছে?']
    : ['student', 'parent'].includes(user.role) ? ['আমার বকেয়া বেতন কত?', 'আমার ফলাফল বলুন'] : user.role === 'teacher' ? ['আজ কারা অনুপস্থিত?', 'আমার ক্লাস কখন?'] : ['কার কার বেতন বাকি?', 'আজকের সারসংক্ষেপ দিন']

  return (
    <div className="chat no-print">
      {open && <section className="chat-box" aria-label="সহায়ক চ্যাট">
        <header><i className="bot-head"><Robot size={58} thinking={busy} /></i><span><b>সহায়ক রোবট</b><small>{staff ? 'আপনার প্যানেলের সব তথ্য' : user ? 'শুধু আপনার নিজের তথ্য' : 'স্কুল সম্পর্কে জিজ্ঞাসা করুন'}</small></span><button type="button" onClick={() => setOpen(false)} aria-label="বন্ধ করুন">✕</button></header>
        <div className="chat-log" aria-live="polite">
          {!log.length && <div className="chat-ideas"><div className="hello"><Robot size={140} /><p><b>হ্যালো! আমি পড়ুয়া রোবট।</b>কী জানতে চান?</p></div>{ideas.map((q) => <button type="button" key={q} onClick={() => ask(tr(q))}>{q}</button>)}</div>}
          {log.map((m, i) => (m.role === 'error' ? <p key={i} className="msg error">{m.content}</p> : <Fragment key={i}>{m.role === 'assistant' ? <div className="bot-row"><Robot size={38} still /><p className="msg assistant" data-raw>{m.content}</p></div> : <p className="msg user" data-raw>{m.content}</p>}{m.table && <FullList table={m.table} />}</Fragment>))}
          {busy && <div className="bot-row"><Robot size={38} thinking /><p className="msg assistant">লিখছে…</p></div>}
          <span ref={end} />
        </div>
        <form onSubmit={(e) => { e.preventDefault(); ask(text) }}>
          <input value={text} onChange={(e) => setText(e.target.value)} maxLength={500} placeholder="প্রশ্ন লিখুন" aria-label="প্রশ্ন লিখুন" />
          <button className="btn" disabled={busy || !text.trim()}>পাঠান</button>
        </form>
      </section>}
      <button type="button" className="chat-fab" aria-expanded={open} onClick={() => setOpen(!open)}><span className="fab-label">সহায়ক</span><i><Robot size={104} /></i></button>
    </div>
  )
}
