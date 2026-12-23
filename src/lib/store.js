// ব্রাউজারের localStorage-ই ডেমোর ডাটাবেস। পরে ব্যাকএন্ড বসালে শুধু এই ফাইল বদলাতে হবে।
import { useSyncExternalStore } from 'react'
import { makeSeed, subjectsFor } from './seed.js'
import { makeProgramData } from './programs.js'
import { hash, iso } from './utils.js'

const KEY = 'school-demo-db'
let db = load()
const listeners = new Set()

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY))
    if (saved?.version === 1) return upgradeDemoUsers(saved)
  } catch { /* নতুন ডাটা তৈরি হবে */ }
  return makeSeed()
}
// আগে সেভ হওয়া ডাটার পুরনো ডেমো অ্যাকাউন্ট (admin / demo123) নতুন ইমেইল ও পাসওয়ার্ডে বদলায়
function upgradeDemoUsers(data) {
  const users = data.users.map((u) => (/^u[1-5]$/.test(u.id) && u.password === 'demo123' && !u.username.includes('@')
    ? { ...u, username: u.username + '@demo.com', password: '123456' } : u))
  // আগের ডেমো নাম বদলানো; নিজের দেওয়া নাম থাকলে তাতে হাত পড়ে না
  const settings = data.settings.name === 'নবদিগন্ত স্কুল অ্যান্ড কলেজ' ? { ...data.settings, name: 'ডেমো স্কুল এন্ড কলেজ' } : data.settings
  // পুরনো ডাটায় ভর্তি তথ্য না থাকলে যোগ হয়
  const defaults = makeProgramData(new Date().getFullYear())
  return { ...defaults, ...data, users, settings }
}
function commit(next) {
  db = next
  try { localStorage.setItem(KEY, JSON.stringify(db)) }
  catch { alert('ব্রাউজারে জায়গা নেই, পরিবর্তনটি স্থায়ীভাবে সেভ হয়নি।') }
  listeners.forEach((f) => f())
}
export const useDB = () => useSyncExternalStore((f) => (listeners.add(f), () => listeners.delete(f)), () => db)
export const getDB = () => db
export const update = (fn) => commit({ ...db, ...fn(db) })
export const uid = (p = 'x') => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)
export const addRow = (table, row) => update((d) => ({ [table]: [{ ...row, id: row.id || uid() }, ...d[table]] }))
export const saveRow = (table, row) => update((d) => ({ [table]: d[table].map((r) => (r.id === row.id ? row : r)) }))
export const removeRow = (table, id) => update((d) => ({ [table]: d[table].filter((r) => r.id !== id) }))
export const resetDB = () => commit(makeSeed())
export const importDB = (data) => {
  if (data?.version !== 1 || !Array.isArray(data.students)) throw new Error('bad file')
  commit(upgradeDemoUsers(data))
}

/* ---------- SMS ---------- */
export function sendSMS(list, type = 'নন-মাস্কিং') {
  if (!list.length) return 0
  const can = list.slice(0, Math.max(0, db.settings.smsBalance))
  update((d) => ({
    sms: [...can.map((m) => ({ id: uid('s'), date: new Date().toISOString(), type, ...m })), ...d.sms].slice(0, 500),
    settings: { ...d.settings, smsBalance: d.settings.smsBalance - can.length },
  }))
  return can.length
}

/* ---------- হাজিরা ---------- */
export const isWeekend = (date) => [5, 6].includes(new Date(date + 'T12:00').getDay())
export function statusOf(d, date, s) {
  const saved = d.attendance[date]?.[s.id]
  if (saved) return saved
  if (date > iso() || isWeekend(date)) return ''
  const r = hash(date + s.id) % 100
  return r < 5 ? 'A' : r < 8 ? 'L' : 'P'
}
export const markAttendance = (date, map) => update((d) => ({ attendance: { ...d.attendance, [date]: { ...d.attendance[date], ...map } } }))

/* ---------- রেজাল্ট ---------- */
export function marksOf(d, examId, s) {
  const saved = d.marks[examId]?.[s.id] || {}
  const exam = d.exams.find((e) => e.id === examId)
  const seeded = examId === 'e1' || examId === 'e2'
  return Object.fromEntries(subjectsFor(s.cls).map((sub) => {
    let v = saved[sub]
    if (v === undefined && seeded && exam) { const h = hash(examId + s.id + sub); v = h % 40 === 0 ? 25 : 45 + (h % 53) }
    return [sub, v ?? '']
  }))
}
