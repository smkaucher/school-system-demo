import { useState } from 'react'
import { useDB, update, addRow, saveRow, marksOf, sendSMS } from '../../lib/store.js'
import { subjectsFor } from '../../lib/seed.js'
import { bn, exportCSV, iso } from '../../lib/utils.js'
import { PageHead, Table, ClassPicker, Modal, Form } from '../../components/ui.jsx'
import { Marksheet, result, gpaText } from '../../components/Documents.jsx'
import { useUser } from '../../lib/auth.js'

export default function Results() {
  const db = useDB()
  const user = useUser()
  const [examId, setExam] = useState('e2')
  const [f, setF] = useState({ cls: '১০ম', sec: 'ক' })
  const [subject, setSubject] = useState('বাংলা')
  const [tab, setTab] = useState('entry')
  const [sheet, setSheet] = useState(null)
  const [adding, setAdding] = useState(false)
  const exam = db.exams.find((e) => e.id === examId)
  const subs = subjectsFor(f.cls)
  const sub = subs.includes(subject) ? subject : subs[0]
  const list = db.students.filter((s) => s.cls === f.cls && s.sec === f.sec)

  const setMark = (s, v) => {
    const mark = v === '' ? '' : Math.min(100, Math.max(0, Math.round(Number(v))))
    update((d) => ({ marks: { ...d.marks, [examId]: { ...d.marks[examId], [s.id]: { ...d.marks[examId]?.[s.id], [sub]: mark } } } }))
  }
  // মেধাক্রম: কৃতকার্য আগে, তারপর জিপিএ, তারপর মোট নম্বর
  const merit = list.map((s) => ({ ...s, r: result(db, examId, s) }))
    .sort((a, b) => b.r.gpa - a.r.gpa || b.r.total - a.r.total)
    .map((s, i) => ({ ...s, pos: i + 1, total: s.r.total, gpa: gpaText(s.r) }))
  const cols = [{ key: 'pos', label: 'মেধাক্রম' }, { key: 'roll', label: 'রোল' }, { key: 'name', label: 'নাম' }, { key: 'total', label: 'মোট' }, { key: 'gpa', label: 'জিপিএ' }]
  const publish = () => {
    saveRow('exams', { ...exam, published: !exam.published })
    if (!exam.published && confirm('এই শাখার অভিভাবকদের SMS পাঠাবেন?'))
      sendSMS(merit.map((s) => ({ to: s.phone, text: `${exam.name}: ${s.name}, মোট ${s.total}, জিপিএ ${s.gpa}` })))
  }

  return (
    <section>
      <PageHead title="পরীক্ষা ও রেজাল্ট">
        {user.role === 'admin' && <><button className="btn ghost" onClick={publish}>{exam.published ? 'প্রকাশ বন্ধ করুন' : 'ফলাফল প্রকাশ করুন'}</button>
          <button className="btn" onClick={() => setAdding(true)}>নতুন পরীক্ষা</button></>}
      </PageHead>
      <div className="toolbar">
        <select aria-label="পরীক্ষা" value={examId} onChange={(e) => setExam(e.target.value)}>{db.exams.map((e) => <option key={e.id} value={e.id}>{e.name} {e.year}</option>)}</select>
        <ClassPicker {...f} onChange={(cls, sec) => setF({ cls, sec })} />
        <span className="badge">{exam.published ? 'প্রকাশিত' : 'অপ্রকাশিত'}</span>
      </div>
      <div className="tabs"><button className={tab === 'entry' ? 'on' : ''} onClick={() => setTab('entry')}>নম্বর এন্ট্রি</button><button className={tab === 'merit' ? 'on' : ''} onClick={() => setTab('merit')}>মেধা তালিকা ও নম্বরপত্র</button></div>
      {tab === 'entry' ? <>
        <div className="toolbar"><select aria-label="বিষয়" value={sub} onChange={(e) => setSubject(e.target.value)}>{subs.map((s) => <option key={s} value={s}>{s}</option>)}</select><span>১০০ নম্বরের মধ্যে, লিখলেই সেভ হয়।</span></div>
        <Table key={`${examId}${f.cls}${f.sec}`} pageSize={30} rows={list} cols={[{ key: 'roll', label: 'রোল' }, { key: 'name', label: 'নাম' }, { key: 'm', label: sub, render: (s) => <input type="number" min="0" max="100" aria-label={s.name} value={marksOf(db, examId, s)[sub]} onChange={(e) => setMark(s, e.target.value)} /> }]} />
      </> : <>
        <div className="toolbar"><button className="btn ghost" onClick={() => exportCSV('merit.csv', cols, merit)}>CSV নামান</button></div>
        <Table pageSize={30} cols={cols} rows={merit} actions={(s) => <button className="link" onClick={() => setSheet(s)}>নম্বরপত্র</button>} />
      </>}
      {sheet && <Modal title="নম্বরপত্র" onClose={() => setSheet(null)}><Marksheet student={sheet} examId={examId} /></Modal>}
      {adding && <Modal title="নতুন পরীক্ষা" onClose={() => setAdding(false)}>
        <Form fields={[{ key: 'name', label: 'পরীক্ষার নাম' }, { key: 'date', label: 'তারিখ', type: 'date' }]} initial={{ date: iso() }}
          onSubmit={(v) => { const id = 'ex' + Date.now(); addRow('exams', { ...v, id, year: Number(v.date.slice(0, 4)), published: false }); setExam(id); setAdding(false) }} />
      </Modal>}
    </section>
  )
}
