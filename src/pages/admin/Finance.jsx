import { tr } from '../../i18n/index.js'
import { useState } from 'react'
import { useDB, getDB, update, sendSMS } from '../../lib/store.js'
import { CLASSES } from '../../lib/seed.js'
import { bn, taka, iso, MONTHS, exportCSV } from '../../lib/utils.js'
import { PageHead, Table, ClassPicker, Modal, Form, Crud, Stat } from '../../components/ui.jsx'
import { Receipt } from '../../components/Documents.jsx'

export function collectFee(studentId, months, method) {
  const d = getDB()
  const s = d.students.find((x) => x.id === studentId)
  const n = Math.min(months, 12 - s.paid)
  if (n < 1) return null
  const payment = { id: 'R' + Date.now().toString().slice(-8), date: iso(), studentId, months: n, from: s.paid, method, amount: n * d.fees[s.cls] }
  update((x) => ({ payments: [payment, ...x.payments], students: x.students.map((y) => (y.id === s.id ? { ...y, paid: y.paid + n } : y)) }))
  sendSMS([{ to: s.phone, text: `${s.name}-এর ${n} মাসের বেতন ৳${payment.amount} গৃহীত হয়েছে। রশিদ ${payment.id}` }])
  return payment
}

export function Fees() {
  const db = useDB()
  const [tab, setTab] = useState('due')
  const [f, setF] = useState({ cls: '', sec: '', q: '' })
  const [pay, setPay] = useState(null)
  const [receipt, setReceipt] = useState(null)
  const list = db.students.filter((s) => (!f.cls || s.cls === f.cls) && (!f.sec || s.sec === f.sec) && (!f.q || `${s.name} ${tr(s.name)} ${s.id}`.toLowerCase().includes(f.q.toLowerCase())))
  const due = list.filter((s) => s.paid < 12).map((s) => ({ ...s, dueMonths: 12 - s.paid, due: (12 - s.paid) * db.fees[s.cls], from: MONTHS[s.paid] }))
  const dueCols = [{ key: 'id', label: 'আইডি' }, { key: 'name', label: 'নাম' }, { key: 'cls', label: 'শ্রেণি' }, { key: 'sec', label: 'শাখা' }, { key: 'from', label: 'বকেয়া শুরু' }, { key: 'dueMonths', label: 'মাস' }, { key: 'due', label: 'টাকা', render: (r) => taka(r.due) }]
  return (
    <section>
      <PageHead title="ফি ও বেতন আদায়" />
      <div className="tabs">{[['due', 'বকেয়া ও আদায়'], ['paid', 'রশিদ'], ['setup', 'ফি নির্ধারণ']].map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}</div>
      {tab === 'due' && <>
        <div className="toolbar">
          <ClassPicker all cls={f.cls} sec={f.sec} onChange={(cls, sec) => setF({ ...f, cls, sec })} />
          <input className="search" placeholder="নাম বা আইডি" aria-label="খুঁজুন" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} />
          <button className="btn ghost" onClick={() => exportCSV('due.csv', dueCols, due)}>CSV নামান</button>
          <button className="btn ghost" onClick={() => confirm(`${due.length} জন অভিভাবককে বকেয়ার SMS পাঠাবেন? (ডেমো)`) && alert(`${sendSMS(due.map((s) => ({ to: s.phone, text: `${s.name}-এর বকেয়া বেতন ৳${s.due}। অনুগ্রহ করে পরিশোধ করুন।` })))}টি SMS গেছে (ডেমো)`)}>বকেয়ার SMS</button>
        </div>
        <Table cols={dueCols} rows={due} actions={(s) => <button className="link" onClick={() => setPay(s)}>ফি নিন</button>} empty="কোনো বকেয়া নেই।" />
      </>}
      {tab === 'paid' && <Table rows={db.payments} cols={[{ key: 'id', label: 'রশিদ' }, { key: 'date', label: 'তারিখ' }, { key: 'studentId', label: 'আইডি' }, { key: 'name', label: 'নাম', render: (p) => db.students.find((s) => s.id === p.studentId)?.name }, { key: 'method', label: 'মাধ্যম' }, { key: 'amount', label: 'টাকা', render: (p) => taka(p.amount) }]} actions={(p) => <button className="link" onClick={() => setReceipt(p)}>রশিদ দেখুন</button>} />}
      {tab === 'setup' && <div className="panel form-grid"><p className="wide">শ্রেণিভিত্তিক মাসিক বেতন (টাকা)। বদলালেই সেভ হয়।</p>{CLASSES.map((c) => <label className="field" key={c}><span>{c}</span><input type="number" min="0" value={db.fees[c]} onChange={(e) => update((d) => ({ fees: { ...d.fees, [c]: Math.max(0, Number(e.target.value)) } }))} /></label>)}</div>}
      {pay && <Modal title={`${pay.name} — ফি গ্রহণ`} onClose={() => setPay(null)}>
        <p>মাসিক {taka(db.fees[pay.cls])}, বকেয়া {bn(pay.dueMonths)} মাস।</p>
        <Form submit="ফি জমা নিন" initial={{ months: 1, method: 'নগদ' }} fields={[{ key: 'months', label: 'কয় মাস', type: 'number' }, { key: 'method', label: 'মাধ্যম', options: ['নগদ', 'bKash', 'Nagad', 'ব্যাংক', 'SSLCommerz'] }]}
          onSubmit={(v) => { const p = collectFee(pay.id, Math.floor(v.months), v.method); if (p) { setPay(null); setReceipt(p) } else alert('কমপক্ষে ১ মাস দিন।') }} />
      </Modal>}
      {receipt && <Modal title="রশিদ" onClose={() => setReceipt(null)}><Receipt payment={receipt} /></Modal>}
    </section>
  )
}

export function Accounts() {
  const db = useDB()
  const income = db.ledger.filter((l) => l.type === 'আয়').reduce((a, l) => a + l.amount, 0) + db.payments.reduce((a, p) => a + p.amount, 0)
  const expense = db.ledger.filter((l) => l.type === 'ব্যয়').reduce((a, l) => a + l.amount, 0)
  return <Crud title="আয়-ব্যয়" table="ledger" fields={[{ key: 'date', label: 'তারিখ', type: 'date' }, { key: 'type', label: 'ধরন', options: ['আয়', 'ব্যয়'] }, { key: 'head', label: 'খাত' }, { key: 'amount', label: 'টাকা', type: 'number' }]}
    extra={<><div className="stats"><Stat label="মোট আয় (ফি সহ)" value={taka(income)} /><Stat label="মোট ব্যয়" value={taka(expense)} /><Stat label="স্থিতি" value={taka(income - expense)} /></div><p>ফি আদায় স্বয়ংক্রিয়ভাবে আয়ে যোগ হয়, তাই নিচে আলাদা করে লিখতে হবে না।</p></>} />
}

export function Payroll() {
  const db = useDB()
  const [month, setMonth] = useState(iso().slice(0, 7))
  const [slip, setSlip] = useState(null)
  const people = [...db.teachers, ...db.staff]
  const rows = people.map((p) => ({ ...p, paid: db.payroll.find((x) => x.month === month && x.empId === p.id) }))
  const pay = (list) => {
    const items = list.filter((p) => !p.paid).map((p) => ({ id: `${month}-${p.id}`, month, empId: p.id, amount: p.salary, date: iso() }))
    if (!items.length) return
    const total = items.reduce((a, x) => a + x.amount, 0)
    if (!confirm(`${items.length} জনের বেতন ${total} টাকা পরিশোধিত হিসেবে লিখবেন?`)) return
    update((d) => ({ payroll: [...d.payroll, ...items], ledger: [{ id: 'pr' + Date.now(), date: iso(), type: 'ব্যয়', head: `বেতন ${month} (${items.length} জন)`, amount: total }, ...d.ledger] }))
  }
  return (
    <section>
      <PageHead title="পে-রোল">
        <input type="month" aria-label="মাস" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} />
        <button className="btn" onClick={() => pay(rows)}>সবার বেতন দিন</button>
      </PageHead>
      <Table rows={rows} cols={[{ key: 'id', label: 'আইডি' }, { key: 'name', label: 'নাম' }, { key: 'designation', label: 'পদবি' }, { key: 'salary', label: 'বেতন', render: (r) => taka(r.salary) }, { key: 'st', label: 'অবস্থা', render: (r) => (r.paid ? 'পরিশোধিত' : 'বাকি') }]}
        actions={(r) => r.paid ? <button className="link" onClick={() => setSlip(r)}>পে-স্লিপ</button> : <button className="link" onClick={() => pay([r])}>পরিশোধ করুন</button>} />
      {slip && <Modal title="পে-স্লিপ" onClose={() => setSlip(null)}><div className="sheet printable"><h2>{db.settings.name}</h2><p>{bn(slip.paid.month)} মাসের পে-স্লিপ</p><p>{slip.name}, {slip.designation} ({slip.id})</p><p className="total">{taka(slip.paid.amount)}</p><p>পরিশোধের তারিখ {bn(slip.paid.date)}</p><button className="btn no-print" onClick={() => window.print()}>প্রিন্ট করুন</button></div></Modal>}
    </section>
  )
}
