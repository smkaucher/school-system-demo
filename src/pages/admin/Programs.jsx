import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Crud, Form } from '../../components/ui.jsx'
import { useDB, update, addRow, saveRow } from '../../lib/store.js'
import { CLASSES } from '../../lib/seed.js'
import { tr } from '../../i18n/index.js'
import { taka, bn } from '../../lib/utils.js'

const cls = { key: 'cls', label: 'শ্রেণি', options: CLASSES }
const TABS = ['শ্রেণিভিত্তিক তথ্য', 'পরীক্ষা ও ফি', 'ভর্তির ধাপ', 'পাতার লেখা']
const TITLE = 'ভর্তি তথ্য ও ফি'

// মাসিক বেতন থাকে db.fees-এ, তাই আলাদা করে সেভ হয়
function saveProgram(db, { monthlyFee, ...row }) {
  if (db.programs.some((p) => p.cls === row.cls && p.id !== row.id)) {
    alert(tr('এই শ্রেণির তথ্য আগেই আছে। সেটি সম্পাদনা করুন।'))
    return false
  }
  row.id ? saveRow('programs', row) : addRow('programs', row)
  update((d) => ({ fees: { ...d.fees, [row.cls]: Number(monthlyFee) } }))
}

export default function Programs() {
  const db = useDB()
  const [tab, setTab] = useState(0)
  const [saved, setSaved] = useState(false)
  return (
    <>
      <div className="toolbar"><Link className="btn ghost" to="/admission">ভর্তি পাতা দেখুন</Link></div>
      <div className="tabs">{TABS.map((t, i) => <button key={t} className={i === tab ? 'on' : ''} onClick={() => { setTab(i); setSaved(false) }}>{t}</button>)}</div>
      {tab === 0 && <Crud key="p" title={TITLE} table="programs" save={(v) => saveProgram(db, v)} prepare={(r) => (r.id ? { ...r, monthlyFee: db.fees[r.cls] } : r)}
        fields={[cls, { key: 'start', label: 'ক্লাস শুরু', type: 'date' }, { key: 'end', label: 'শিক্ষাবর্ষ শেষ', type: 'date' }, { key: 'monthlyFee', label: 'মাসিক বেতন', type: 'number' }, { key: 'admissionFee', label: 'ভর্তি ফি', type: 'number' }, { key: 'sessionFee', label: 'সেশন ফি', type: 'number' }, { key: 'subjects', label: 'বিষয় (কমা দিয়ে)', type: 'textarea' }, { key: 'groups', label: 'বিভাগ (প্রতি লাইনে: নাম: বিষয়)', type: 'textarea', required: false }, { key: 'learning', label: 'কী শিখবে (প্রতি লাইনে একটি)', type: 'textarea' }]}
        cols={[cls, { key: 'start', label: 'ক্লাস শুরু', render: (r) => bn(r.start) }, { key: 'end', label: 'শিক্ষাবর্ষ শেষ', render: (r) => bn(r.end) }, { key: 'monthlyFee', label: 'মাসিক বেতন', render: (r) => taka(db.fees[r.cls]) }, { key: 'admissionFee', label: 'ভর্তি ফি', render: (r) => taka(r.admissionFee) }, { key: 'sessionFee', label: 'সেশন ফি', render: (r) => taka(r.sessionFee) }]} />}
      {tab === 1 && <Crud key="e" title={TITLE} table="examPlan" fields={[cls, { key: 'name', label: 'পরীক্ষার নাম' }, { key: 'date', label: 'তারিখ', type: 'date' }, { key: 'fee', label: 'ফি', type: 'number' }, { key: 'note', label: 'নোট', required: false }]}
        cols={[cls, { key: 'name', label: 'পরীক্ষার নাম' }, { key: 'date', label: 'তারিখ', render: (r) => bn(r.date) }, { key: 'fee', label: 'ফি', render: (r) => taka(r.fee) }]} />}
      {tab === 2 && <Crud key="s" title={TITLE} table="admissionSteps" fields={[{ key: 'order', label: 'ক্রম', type: 'number' }, { key: 'title', label: 'ধাপের নাম' }, { key: 'text', label: 'বিবরণ', type: 'textarea' }]} />}
      {tab === 3 && <div className="panel">
        <h2>ভর্তি পাতার লেখা</h2>
        <Form initial={db.admissionPage} fields={[{ key: 'title', label: 'পাতার শিরোনাম' }, { key: 'open', label: 'অনলাইন আবেদন চালু?', options: ['হ্যাঁ', 'না'] }, { key: 'note', label: 'খরচের নিচের নোট', type: 'textarea', required: false }]}
          onSubmit={(v) => { update(() => ({ admissionPage: v })); setSaved(true) }} />
        {saved && <p className="notice" role="status">সেভ হয়েছে।</p>}
      </div>}
    </>
  )
}
