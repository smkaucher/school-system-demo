import { useState } from 'react'
import { useDB, saveRow, removeRow, update, sendSMS } from '../../lib/store.js'
import { CLASSES, SECTIONS } from '../../lib/seed.js'
import { exportCSV } from '../../lib/utils.js'
import { PageHead, Table, Modal, Form, ClassPicker, Crud } from '../../components/ui.jsx'
import { IdCard } from '../../components/Documents.jsx'

export const nextId = (students) => String(Math.max(260000, ...students.map((s) => Number(s.id))) + 1)
export const nextRoll = (students, cls, sec) => Math.max(0, ...students.filter((s) => s.cls === cls && s.sec === sec).map((s) => s.roll)) + 1

const studentFields = [
  { key: 'name', label: 'নাম' }, { key: 'father', label: 'অভিভাবকের নাম' }, { key: 'phone', label: 'মোবাইল', type: 'tel' },
  { key: 'cls', label: 'শ্রেণি', options: CLASSES }, { key: 'sec', label: 'শাখা', options: SECTIONS }, { key: 'roll', label: 'রোল (ফাঁকা রাখলে স্বয়ংক্রিয়)', type: 'number', required: false },
]

export function Students() {
  const db = useDB()
  const [f, setF] = useState({ cls: '', sec: '', q: '' })
  const [edit, setEdit] = useState(null)
  const [card, setCard] = useState(null)
  const rows = db.students.filter((s) => (!f.cls || s.cls === f.cls) && (!f.sec || s.sec === f.sec) && (!f.q || `${s.name} ${s.id} ${s.phone}`.includes(f.q)))
  const cols = [{ key: 'id', label: 'আইডি' }, { key: 'name', label: 'নাম' }, { key: 'cls', label: 'শ্রেণি' }, { key: 'sec', label: 'শাখা' }, { key: 'roll', label: 'রোল' }, { key: 'father', label: 'অভিভাবক' }, { key: 'phone', label: 'মোবাইল' }]
  const save = (v) => {
    const moved = edit.id && (v.cls !== edit.cls || v.sec !== edit.sec)
    const roll = !v.roll || (moved && v.roll === edit.roll) ? nextRoll(db.students, v.cls, v.sec) : v.roll
    if (edit.id) saveRow('students', { ...v, roll })
    else update((d) => ({ students: [...d.students, { ...v, roll, id: nextId(d.students), paid: new Date().getMonth() }] }))
    setEdit(null)
  }
  return (
    <section>
      <PageHead title="শিক্ষার্থী">
        <ClassPicker all cls={f.cls} sec={f.sec} onChange={(cls, sec) => setF({ ...f, cls, sec })} />
        <input className="search" placeholder="নাম, আইডি বা মোবাইল" aria-label="খুঁজুন" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} />
        <button className="btn ghost" onClick={() => exportCSV('students.csv', cols, rows)}>CSV নামান</button>
        <button className="btn" onClick={() => setEdit({})}>নতুন যোগ করুন</button>
      </PageHead>
      <Table cols={cols} rows={rows} actions={(s) => <>
        <button className="link" onClick={() => setCard(s)}>আইডি কার্ড</button>
        <button className="link" onClick={() => setEdit(s)}>সম্পাদনা</button>
        <button className="link danger" onClick={() => confirm(`${s.name}-কে মুছে ফেলবেন?`) && removeRow('students', s.id)}>মুছুন</button>
      </>} />
      {edit && <Modal title={edit.id ? 'শিক্ষার্থী সম্পাদনা' : 'নতুন শিক্ষার্থী'} onClose={() => setEdit(null)}><Form fields={studentFields} initial={edit} onSubmit={save} /></Modal>}
      {card && <Modal title="আইডি কার্ড" onClose={() => setCard(null)}><IdCard student={card} /></Modal>}
    </section>
  )
}

export function Admissions() {
  const db = useDB()
  const approve = (a) => {
    const sec = SECTIONS.map((s) => [s, db.students.filter((x) => x.cls === a.cls && x.sec === s).length]).sort((x, y) => x[1] - y[1])[0][0]
    const id = nextId(db.students)
    update((d) => ({
      students: [...d.students, { id, name: a.name, father: a.father, phone: a.phone, cls: a.cls, sec, roll: nextRoll(d.students, a.cls, sec), paid: new Date().getMonth() }],
      admissions: d.admissions.map((x) => (x.id === a.id ? { ...x, status: 'ভর্তি হয়েছে', studentId: id } : x)),
    }))
    sendSMS([{ to: a.phone, text: `${a.name}-এর ভর্তি সম্পন্ন। শিক্ষার্থী আইডি ${id}।` }])
  }
  return (
    <section>
      <PageHead title="ভর্তি আবেদন" />
      <Table cols={[{ key: 'date', label: 'তারিখ' }, { key: 'name', label: 'নাম' }, { key: 'father', label: 'অভিভাবক' }, { key: 'phone', label: 'মোবাইল' }, { key: 'cls', label: 'শ্রেণি' }, { key: 'status', label: 'অবস্থা' }, { key: 'studentId', label: 'আইডি' }]}
        rows={db.admissions}
        actions={(a) => a.status === 'অপেক্ষমাণ' && <>
          <button className="link" onClick={() => approve(a)}>ভর্তি নিন</button>
          <button className="link danger" onClick={() => saveRow('admissions', { ...a, status: 'বাতিল' })}>বাতিল করুন</button>
        </>} />
    </section>
  )
}

const personFields = [{ key: 'name', label: 'নাম' }, { key: 'designation', label: 'পদবি' }, { key: 'phone', label: 'মোবাইল', type: 'tel' }, { key: 'salary', label: 'মূল বেতন', type: 'number' }]
export const Teachers = () => <Crud title="শিক্ষক" table="teachers" fields={[...personFields, { key: 'subject', label: 'বিষয়' }]} />
export const Staff = () => <Crud title="স্টাফ" table="staff" fields={personFields} />
