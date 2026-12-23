import { lang } from '../../i18n/index.js'
import { useState } from 'react'
import { useDB, getDB, update, sendSMS, resetDB, importDB, statusOf } from '../../lib/store.js'
import { CLASSES, SECTIONS } from '../../lib/seed.js'
import { bn, taka, iso, downloadFile, exportCSV } from '../../lib/utils.js'
import { PageHead, Table, Form, Crud, Stat } from '../../components/ui.jsx'
import { ROLE_NAMES } from '../../lib/auth.js'
import { workingDay } from './Dashboard.jsx'

export function Messaging() {
  const db = useDB()
  const [msg, setMsg] = useState('')
  const [n, setN] = useState(0)
  const send = (v) => {
    const students = getDB().students.filter((s) => !v.cls || v.cls === 'সবাই' || s.cls === v.cls)
    const to = v.group === 'শিক্ষক' ? getDB().teachers : students
    if (!confirm(`${to.length} জনকে পাঠাবেন? (ডেমো)`)) return
    if (v.type === 'ইমেইল') {
      update((d) => ({ emails: [{ id: 'm' + Date.now(), date: new Date().toISOString(), to: `${v.group} (${to.length} জন)`, text: v.text }, ...d.emails] }))
      setMsg('ইমেইল লগে যোগ হয়েছে (ডেমো)।')
    } else {
      const sent = sendSMS(to.map((p) => ({ to: p.phone, text: v.text })), v.type)
      setMsg(`${bn(sent)}টি পাঠানো হয়েছে (ডেমো)।${sent < to.length ? ' ব্যালেন্স শেষ।' : ''}`)
    }
    setN(n + 1)
  }
  return (
    <section>
      <PageHead title="SMS ও ইমেইল"><button className="btn ghost" onClick={() => update((d) => ({ settings: { ...d.settings, smsBalance: d.settings.smsBalance + 1000 } }))}>ডেমো ব্যালেন্স যোগ করুন</button></PageHead>
      <div className="stats"><Stat label="SMS ব্যালেন্স" value={bn(db.settings.smsBalance)} /></div>
      <div className="panel">
        <Form key={n} submit="বার্তা পাঠান" onSubmit={send} fields={[{ key: 'group', label: 'কাকে', options: ['অভিভাবক', 'শিক্ষক'] }, { key: 'cls', label: 'শ্রেণি (অভিভাবকের ক্ষেত্রে)', options: ['সবাই', ...CLASSES], required: false }, { key: 'type', label: 'ধরন', options: ['মাস্কিং', 'নন-মাস্কিং', 'ভয়েস SMS', 'ইমেইল'] }, { key: 'text', label: 'বার্তা', type: 'textarea' }]} />
        {msg && <p className="notice" role="status">{msg}</p>}
      </div>
      <h2>পাঠানো বার্তা</h2>
      <Table rows={[...db.sms, ...db.emails.map((e) => ({ ...e, type: 'ইমেইল' }))].sort((a, b) => b.date.localeCompare(a.date))} cols={[{ key: 'date', label: 'সময়', render: (r) => new Date(r.date).toLocaleString(lang === 'en' ? 'en-GB' : 'bn-BD') }, { key: 'type', label: 'ধরন' }, { key: 'to', label: 'প্রাপক' }, { key: 'text', label: 'বার্তা' }]} />
    </section>
  )
}

export function Reports() {
  const db = useDB()
  const [date, setDate] = useState(workingDay())
  const att = CLASSES.flatMap((c) => SECTIONS.map((s) => {
    const list = db.students.filter((x) => x.cls === c && x.sec === s)
    const count = (k) => list.filter((x) => statusOf(db, date, x) === k).length
    return { id: c + s, cls: c, sec: s, total: list.length, p: count('P'), a: count('A'), l: count('L') }
  }))
  const income = [...db.payments.filter((p) => p.date === date).map((p) => ({ id: p.id, head: `ফি — ${p.studentId}`, type: 'আয়', amount: p.amount })), ...db.ledger.filter((l) => l.date === date)]
  const sum = (t) => income.filter((x) => x.type === t).reduce((a, x) => a + x.amount, 0)
  const cols = [{ key: 'cls', label: 'শ্রেণি' }, { key: 'sec', label: 'শাখা' }, { key: 'total', label: 'মোট' }, { key: 'p', label: 'উপস্থিত' }, { key: 'l', label: 'দেরি' }, { key: 'a', label: 'অনুপস্থিত' }]
  return (
    <section>
      <PageHead title="দৈনিক রিপোর্ট">
        <input type="date" aria-label="তারিখ" max={iso()} value={date} onChange={(e) => setDate(e.target.value)} />
        <button className="btn ghost" onClick={() => exportCSV(`attendance-${date}.csv`, cols, att)}>CSV নামান</button>
        <button className="btn" onClick={() => window.print()}>প্রিন্ট করুন</button>
      </PageHead>
      <div className="printable">
        <div className="stats"><Stat label="দিনের আয়" value={taka(sum('আয়'))} /><Stat label="দিনের ব্যয়" value={taka(sum('ব্যয়'))} /></div>
        <h2>আর্থিক বিবরণ</h2>
        <Table pageSize={500} rows={income} cols={[{ key: 'head', label: 'খাত' }, { key: 'type', label: 'ধরন' }, { key: 'amount', label: 'টাকা', render: (r) => taka(r.amount) }]} />
        <h2>হাজিরা</h2>
        <Table pageSize={100} rows={att} cols={cols} />
      </div>
    </section>
  )
}

export const Website = () => {
  const [t, setT] = useState(0)
  const d = { key: 'date', label: 'তারিখ', type: 'date' }, title = { key: 'title', label: 'শিরোনাম' }, body = { key: 'body', label: 'বিস্তারিত', type: 'textarea' }, name = { key: 'name', label: 'নাম' }
  const items = [
    ['নোটিশ', <Crud title="নোটিশ" table="notices" fields={[d, title, body]} />],
    ['ইভেন্ট', <Crud title="নিউজ ও ইভেন্ট" table="events" fields={[d, title, body]} />],
    ['গ্যালারি', <Crud title="ফটো গ্যালারি" table="gallery" fields={[title, { key: 'url', label: 'ছবির লিংক', required: false }]} />],
    ['পরিচালনা পর্ষদ', <Crud title="পরিচালনা পর্ষদ" table="committee" fields={[name, { key: 'role', label: 'পদ' }]} />],
    ['মতামত', <Crud title="মতামত" table="testimonials" fields={[name, { key: 'text', label: 'মতামত', type: 'textarea' }]} />],
    ['প্রশ্নোত্তর', <Crud title="প্রশ্নোত্তর" table="faqs" fields={[{ key: 'q', label: 'প্রশ্ন' }, { key: 'a', label: 'উত্তর', type: 'textarea' }]} />],
    ['যোগাযোগ বার্তা', <Crud title="যোগাযোগ বার্তা" table="messages" fields={[d, name, { key: 'phone', label: 'মোবাইল' }, { key: 'text', label: 'বার্তা', type: 'textarea' }]} />],
  ]
  return <><div className="tabs">{items.map(([l], n) => <button key={l} className={n === t ? 'on' : ''} onClick={() => setT(n)}>{l}</button>)}</div><div key={t}>{items[t][1]}</div></>
}

export function Users() {
  return <Crud keep={['u1']} title="ইউজার ও রোল (ডেমো)" table="users" fields={[{ key: 'name', label: 'নাম' }, { key: 'username', label: 'ইউজারনেম' }, { key: 'password', label: 'ডেমো পাসওয়ার্ড' }, { key: 'role', label: 'রোল', options: Object.keys(ROLE_NAMES) }, { key: 'ref', label: 'সংযুক্ত আইডি (শিক্ষার্থী বা শিক্ষক)', required: false }]} cols={[{ key: 'name', label: 'নাম' }, { key: 'username', label: 'ইউজারনেম' }, { key: 'role', label: 'রোল', render: (r) => ROLE_NAMES[r.role] }, { key: 'ref', label: 'সংযুক্ত আইডি' }]} />
}

export function Settings() {
  const db = useDB()
  return (
    <section>
      <PageHead title="সেটিংস" />
      <div className="panel">
        <Form initial={{ ...db.settings, smsOnAbsent: db.settings.smsOnAbsent ? 'হ্যাঁ' : 'না' }}
          onSubmit={(v) => { update((d) => ({ settings: { ...d.settings, ...v, smsOnAbsent: v.smsOnAbsent === 'হ্যাঁ', smsBalance: d.settings.smsBalance } })); alert('সেভ হয়েছে।') }}
          fields={[{ key: 'name', label: 'প্রতিষ্ঠানের নাম' }, { key: 'tagline', label: 'স্লোগান' }, { key: 'address', label: 'ঠিকানা' }, { key: 'phone', label: 'ফোন' }, { key: 'email', label: 'ইমেইল', type: 'email' }, { key: 'eiin', label: 'EIIN' }, { key: 'lateAfter', label: 'কখন থেকে দেরি', type: 'time' }, { key: 'smsOnAbsent', label: 'অনুপস্থিত ও দেরিতে SMS', options: ['হ্যাঁ', 'না'] }, { key: 'about', label: 'প্রতিষ্ঠান পরিচিতি', type: 'textarea' }]} />
      </div>
      <div className="panel">
        <h2>ডাটা ব্যাকআপ</h2>
        <div className="toolbar">
          <button className="btn" onClick={() => downloadFile(`backup-${iso()}.json`, JSON.stringify(getDB()), 'application/json')}>ব্যাকআপ নামান</button>
          <label className="btn ghost">ব্যাকআপ ফেরত আনুন<input type="file" accept=".json" hidden onChange={async (e) => { const f = e.target.files[0]; if (!f) return; try { const data = JSON.parse((await f.text()).replace(/^\uFEFF/, '')); if (confirm('বর্তমান সব ডাটা বদলে যাবে। চালিয়ে যাবেন?')) importDB(data) } catch { alert('ফাইলটি এই সিস্টেমের ব্যাকআপ নয়।') } e.target.value = '' }} /></label>
          <button className="btn ghost danger" onClick={() => confirm('সব পরিবর্তন মুছে ডেমো ডাটা ফিরিয়ে আনবেন?') && resetDB()}>ডেমো ডাটা রিসেট</button>
        </div>
      </div>
    </section>
  )
}
