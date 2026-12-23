import { useState, useRef } from 'react'
import { useDB, getDB, statusOf, markAttendance, sendSMS, update, isWeekend } from '../../lib/store.js'
import { bn, iso } from '../../lib/utils.js'
import { PageHead, Table, ClassPicker } from '../../components/ui.jsx'
import { workingDay } from './Dashboard.jsx'

const LABEL = { P: 'উপস্থিত', A: 'অনুপস্থিত', L: 'দেরি' }
const Choice = ({ value, onChange, name }) => (
  <span className="choice" role="radiogroup" aria-label={name}>
    {Object.entries(LABEL).map(([k, l]) => <button type="button" role="radio" aria-checked={value === k} key={k} className={value === k ? 'on ' + k : ''} onClick={() => onChange(k)}>{l}</button>)}
  </span>
)

function ClassAttendance() {
  const db = useDB()
  const [date, setDate] = useState(workingDay())
  const [f, setF] = useState({ cls: '১০ম', sec: 'ক' })
  const [draft, setDraft] = useState({})
  const [msg, setMsg] = useState('')
  const list = db.students.filter((s) => s.cls === f.cls && s.sec === f.sec)
  const val = (s) => draft[s.id] || statusOf(db, date, s) || 'P'
  const reset = () => { setDraft({}); setMsg('') }
  const save = () => {
    const map = Object.fromEntries(list.map((s) => [s.id, val(s)]))
    const notify = list.filter((s) => map[s.id] !== 'P' && db.attendance[date]?.[s.id] !== map[s.id])
    markAttendance(date, map)
    const sent = db.settings.smsOnAbsent ? sendSMS(notify.map((s) => ({ to: s.phone, text: `${s.name} ${date} তারিখে ${LABEL[map[s.id]]}। — ${db.settings.name}` }))) : 0
    setDraft({})
    setMsg(`হাজিরা সেভ হয়েছে। SMS গেছে ${bn(sent)}টি (ডেমো)।`)
  }
  return (
    <>
      <div className="toolbar">
        <input type="date" aria-label="তারিখ" value={date} max={iso()} onChange={(e) => { setDate(e.target.value); reset() }} />
        <ClassPicker {...f} onChange={(cls, sec) => { setF({ cls, sec }); reset() }} />
        <button className="btn" onClick={save} disabled={isWeekend(date)}>হাজিরা সেভ করুন</button>
      </div>
      {isWeekend(date) && <p className="notice">শুক্র ও শনিবার ছুটি।</p>}
      {msg && <p className="notice" role="status">{msg}</p>}
      <Table pageSize={100} cols={[{ key: 'roll', label: 'রোল' }, { key: 'name', label: 'নাম' }, { key: 'st', label: 'হাজিরা', render: (s) => <Choice name={s.name} value={val(s)} onChange={(k) => setDraft({ ...draft, [s.id]: k })} /> }]} rows={list} />
    </>
  )
}

function Scan() {
  const db = useDB()
  const [code, setCode] = useState('')
  const [log, setLog] = useState([])
  const ref = useRef()
  const submit = (e) => {
    e.preventDefault()
    const d = getDB()
    const s = d.students.find((x) => x.id === code.trim())
    const time = new Date().toTimeString().slice(0, 5)
    if (!s) setLog([{ id: Date.now(), text: `${code} আইডির কোনো শিক্ষার্থী নেই` }, ...log])
    else {
      const st = time > d.settings.lateAfter ? 'L' : 'P'
      const done = d.attendance[iso()]?.[s.id]
      if (!done) {
        markAttendance(iso(), { [s.id]: st })
        sendSMS([{ to: s.phone, text: `${s.name} ${time} টায় প্রতিষ্ঠানে প্রবেশ করেছে।` }])
      }
      setLog([{ id: Date.now(), text: done ? `${s.name}-এর হাজিরা আগেই নেওয়া হয়েছে` : `${s.name} (${s.cls} ${s.sec}) — ${LABEL[st]}, ${bn(time)}` }, ...log])
    }
    setCode('')
    ref.current.focus()
  }
  return (
    <div className="panel">
      <h2>কার্ড বা বারকোড স্ক্যান</h2>
      <p>USB বারকোড বা RFID রিডার আইডি টাইপ করে Enter দেয়। পরীক্ষা করতে হাতে {bn(db.students[0].id)} (ইংরেজি অঙ্কে {db.students[0].id}) লিখুন। {bn(db.settings.lateAfter)}-এর পরে এলে “দেরি” ধরা হবে।</p>
      <form className="toolbar" onSubmit={submit}>
        <input ref={ref} autoFocus required inputMode="numeric" aria-label="শিক্ষার্থী আইডি" placeholder="শিক্ষার্থী আইডি" value={code} onChange={(e) => setCode(e.target.value)} />
        <button className="btn">হাজিরা দিন</button>
      </form>
      {log.map((l) => <p key={l.id} className="notice">{l.text}</p>)}
    </div>
  )
}

function StaffAttendance() {
  const db = useDB()
  const [date, setDate] = useState(workingDay())
  const rows = [...db.teachers, ...db.staff]
  const set = (id, v) => update((d) => ({ staffAttendance: { ...d.staffAttendance, [date]: { ...d.staffAttendance[date], [id]: v } } }))
  return (
    <>
      <div className="toolbar"><input type="date" aria-label="তারিখ" value={date} max={iso()} onChange={(e) => setDate(e.target.value)} /><span>বাটনে চাপলেই সেভ হয়।</span></div>
      <Table pageSize={25} rows={rows} cols={[{ key: 'id', label: 'আইডি' }, { key: 'name', label: 'নাম' }, { key: 'designation', label: 'পদবি' }, { key: 'st', label: 'হাজিরা', render: (r) => <Choice name={r.name} value={db.staffAttendance[date]?.[r.id]} onChange={(v) => set(r.id, v)} /> }]} />
    </>
  )
}

export default function Attendance() {
  const [tab, setTab] = useState(0)
  const tabs = [['শিক্ষার্থী', <ClassAttendance />], ['স্ক্যান / RFID', <Scan />], ['শিক্ষক ও স্টাফ', <StaffAttendance />]]
  return (
    <section>
      <PageHead title="হাজিরা" />
      <div className="tabs">{tabs.map((t, i) => <button key={t[0]} className={i === tab ? 'on' : ''} onClick={() => setTab(i)}>{t[0]}</button>)}</div>
      {tabs[tab][1]}
    </section>
  )
}
