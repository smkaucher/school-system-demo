import { useState } from 'react'
import { useParams, Link, Navigate } from 'react-router-dom'
import { useDB, statusOf } from '../../lib/store.js'
import { bn, taka, iso, MONTHS } from '../../lib/utils.js'
import { useUser, logout } from '../../lib/auth.js'
import { PageHead, Table, Modal, Stat } from '../../components/ui.jsx'
import { Marksheet, Receipt, IdCard } from '../../components/Documents.jsx'
import { Shell } from '../../components/Layout.jsx'
import { Banner } from '../../components/Banner.jsx'
import { Checkout } from '../../components/Checkout.jsx'

const ICONS = { '': 'home', attendance: 'check', results: 'award', fees: 'wallet', routine: 'calendar', academic: 'book', idcard: 'card' }

/* শিক্ষার্থী ও অভিভাবক পোর্টাল */
export default function Portal() {
  const db = useDB()
  const user = useUser()
  const { page = '' } = useParams()
  const [receipt, setReceipt] = useState(null)
  const [payOpen, setPayOpen] = useState(false)
  const s = db.students.find((x) => x.id === user.ref)
  if (!s) return <div className="login"><div className="panel"><p>এই অ্যাকাউন্টের সাথে কোনো শিক্ষার্থী যুক্ত নেই। অ্যাডমিনকে জানান।</p><button className="btn" onClick={logout}>লগআউট</button></div></div>

  const days = Array.from({ length: 30 }, (_, i) => iso(new Date(Date.now() - i * 86400000))).map((date) => ({ id: date, date, st: statusOf(db, date, s) })).filter((d) => d.st)
  const present = days.filter((d) => d.st !== 'A').length
  const due = Math.max(0, 12 - s.paid)
  const mine = (r) => r.cls === s.cls && (!r.sec || r.sec === s.sec)
  const exams = db.exams.filter((e) => e.published)

  const count = (st) => days.filter((d) => d.st === st).length
  const homework = db.homework.filter(mine)
  const ST = { P: 'উপস্থিত', A: 'অনুপস্থিত', L: 'দেরি' }
  const feeBook = (
    <div className="panel">
      <div className="panel-head"><h2>বেতন বই</h2>{due > 0 && <button className="btn accent" onClick={() => setPayOpen(true)}>অনলাইনে বেতন দিন</button>}</div>
      <ol className="feebook">{MONTHS.map((m, i) => <li key={m} className={i < s.paid ? 'paid' : ''}><b>{m}</b><span>{i < s.paid ? 'পরিশোধিত' : 'বাকি'}</span></li>)}</ol>
    </div>
  )
  const calendar = <div className="cal">{[...days].reverse().map((d) => <span key={d.date} className={d.st} title={`${bn(d.date)}: ${ST[d.st]}`}>{bn(Number(d.date.slice(8)))}</span>)}</div>

  const tabs = [
    ['', 'ড্যাশবোর্ড', <>
      <div className="stats">
        <Stat icon="check" label="৩০ দিনে উপস্থিতি" value={`${bn(days.length ? Math.round((100 * present) / days.length) : 0)}%`} />
        <Stat icon="calendar" label="উপস্থিত দিন" value={bn(present)} note={`মোট ${bn(days.length)} কর্মদিবসে`} />
        <Stat icon="wallet" tone={due ? 'red' : ''} label="বকেয়া বেতন" value={taka(due * db.fees[s.cls])} note={due ? `${MONTHS[s.paid]} থেকে` : 'সব পরিশোধিত'} />
        <Stat icon="book" tone="gold" label="হোমওয়ার্ক" value={bn(homework.length)} />
      </div>
      {feeBook}
      <div className="two">
        <div className="panel">
          <h2>৩০ দিনের হাজিরা</h2>
          {calendar}
          <p className="legend">{Object.entries(ST).map(([k, l]) => <span key={k}><i className={k} />{l} {bn(count(k))}</span>)}</p>
        </div>
        <div className="panel">
          <h2>সাম্প্রতিক নোটিশ</h2>
          {db.notices.slice(0, 4).map((n) => <p className="note" key={n.id}><b>{n.title}</b><small>{bn(n.date)}</small>{n.body}</p>)}
        </div>
      </div></>],
    ['attendance', 'হাজিরা', <><div className="panel">{calendar}</div><Table rows={days} pageSize={31} cols={[{ key: 'date', label: 'তারিখ' }, { key: 'st', label: 'অবস্থা', render: (r) => <span className={`tag ${r.st}`}>{ST[r.st]}</span> }]} /></>],
    ['results', 'রেজাল্ট', exams.map((e) => <div className="panel" key={e.id}><Marksheet student={s} examId={e.id} /></div>)],
    ['fees', 'ফি', <>
      {feeBook}
      <Table rows={db.payments.filter((p) => p.studentId === s.id)} cols={[{ key: 'id', label: 'রশিদ' }, { key: 'date', label: 'তারিখ' }, { key: 'method', label: 'মাধ্যম' }, { key: 'amount', label: 'টাকা', render: (p) => taka(p.amount) }]} actions={(p) => <button className="link" onClick={() => setReceipt(p)}>রশিদ দেখুন</button>} empty="এখনো কোনো রশিদ নেই।" /></>],
    ['routine', 'রুটিন', <><h2>ক্লাস</h2><Table pageSize={40} rows={db.classRoutine.filter(mine)} cols={[{ key: 'day', label: 'বার' }, { key: 'time', label: 'সময়' }, { key: 'subject', label: 'বিষয়' }, { key: 'teacher', label: 'শিক্ষক' }]} /><h2>পরীক্ষা</h2><Table rows={db.examRoutine.filter((r) => r.cls === s.cls)} cols={[{ key: 'date', label: 'তারিখ' }, { key: 'time', label: 'সময়' }, { key: 'subject', label: 'বিষয়' }, { key: 'room', label: 'কক্ষ' }]} /></>],
    ['academic', 'পড়াশোনা', <><h2>হোমওয়ার্ক</h2><Table rows={homework} cols={[{ key: 'subject', label: 'বিষয়' }, { key: 'task', label: 'কাজ' }, { key: 'due', label: 'জমা' }]} /><h2>লেকচার</h2><Table rows={db.lectures.filter((r) => r.cls === s.cls)} cols={[{ key: 'subject', label: 'বিষয়' }, { key: 'title', label: 'শিরোনাম' }, { key: 'note', label: 'নোট' }, { key: 'link', label: 'লিংক', render: (r) => /^https?:\/\//.test(r.link) ? <a href={r.link} target="_blank" rel="noreferrer">খুলুন</a> : '—' }]} /></>],
    ['idcard', 'আইডি কার্ড', <IdCard student={s} />],
  ]
  const current = tabs.find((t) => t[0] === page)
  if (!current) return <Navigate to="/portal" replace />
  return (
    <Shell links={tabs.map(([key, label]) => ({ to: `/portal/${key}`, label, icon: ICONS[key] }))}>
      <section>
        {page ? <div className="no-print"><PageHead title={current[1]}><span>{s.name}, শ্রেণি {s.cls} {s.sec}, রোল {bn(s.roll)}</span></PageHead></div>
          : <div className="no-print"><Banner name={user.name} detail={`${s.name}, শ্রেণি ${s.cls}, শাখা ${s.sec}, রোল ${s.roll}`} /></div>}
        {current[2]}
      </section>
      {payOpen && <Checkout student={s} onClose={() => setPayOpen(false)} />}
      {receipt && <Modal title="রশিদ" onClose={() => setReceipt(null)}><Receipt payment={receipt} /></Modal>}
    </Shell>
  )
}
