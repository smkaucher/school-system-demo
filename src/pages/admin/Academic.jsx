import { useState } from 'react'
import { useDB } from '../../lib/store.js'
import { CLASSES, SECTIONS } from '../../lib/seed.js'
import { Crud } from '../../components/ui.jsx'

const cls = { key: 'cls', label: 'শ্রেণি', options: CLASSES }
const sec = { key: 'sec', label: 'শাখা', options: SECTIONS }
const subject = { key: 'subject', label: 'বিষয়' }
const Tabs = ({ items }) => {
  const [i, setI] = useState(0)
  return <><div className="tabs">{items.map(([l], n) => <button key={l} className={n === i ? 'on' : ''} onClick={() => setI(n)}>{l}</button>)}</div><div key={i}>{items[i][1]}</div></>
}

export function Routine() {
  useDB()
  return <Tabs items={[
    ['ক্লাস রুটিন', <Crud title="ক্লাস রুটিন" table="classRoutine" fields={[cls, sec, { key: 'day', label: 'বার', options: ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ'] }, { key: 'time', label: 'সময়' }, subject, { key: 'teacher', label: 'শিক্ষক' }]} />],
    ['পরীক্ষার রুটিন', <Crud title="পরীক্ষার রুটিন" table="examRoutine" fields={[{ key: 'exam', label: 'পরীক্ষা' }, cls, { key: 'date', label: 'তারিখ', type: 'date' }, { key: 'time', label: 'সময়' }, subject, { key: 'room', label: 'কক্ষ' }]} />],
  ]} />
}
export const Academic = () => <Tabs items={[
  ['হোমওয়ার্ক', <Crud title="হোমওয়ার্ক" table="homework" fields={[cls, sec, subject, { key: 'task', label: 'কাজ', type: 'textarea' }, { key: 'due', label: 'জমার তারিখ', type: 'date' }]} />],
  ['লেসন প্ল্যান', <Crud title="লেসন প্ল্যান" table="lessonPlans" fields={[cls, subject, { key: 'topic', label: 'পাঠ' }, { key: 'date', label: 'তারিখ', type: 'date' }, { key: 'teacher', label: 'শিক্ষক' }, { key: 'note', label: 'নোট', type: 'textarea' }]} />],
  ['লেকচার', <Crud title="লেকচার" table="lectures" fields={[cls, subject, { key: 'title', label: 'শিরোনাম' }, { key: 'link', label: 'ভিডিও বা ফাইলের লিংক', required: false }, { key: 'note', label: 'নোট', type: 'textarea' }]} />],
]} />

export const Inventory = () => <Crud title="ইনভেন্টরি" table="inventory" fields={[{ key: 'item', label: 'জিনিস' }, { key: 'qty', label: 'পরিমাণ', type: 'number' }, { key: 'unit', label: 'একক' }, { key: 'location', label: 'কোথায়' }]} />
export const Transport = () => <Crud title="পরিবহন" table="transport" fields={[{ key: 'route', label: 'রুট' }, { key: 'vehicle', label: 'গাড়ি' }, { key: 'driver', label: 'চালক' }, { key: 'phone', label: 'মোবাইল', type: 'tel' }, { key: 'seats', label: 'সিট', type: 'number' }, { key: 'fee', label: 'মাসিক ভাড়া', type: 'number' }]} />
