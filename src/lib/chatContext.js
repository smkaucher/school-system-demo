/* চ্যাটবটকে কোন তথ্য দেওয়া হবে তা এখানে ঠিক হয়। বট এর বাইরের কিছু দেখে না। */
import { statusOf } from './store.js'
import { CLASSES } from './seed.js'
import { iso, MONTHS } from './utils.js'
import { ROLE_NAMES } from './auth.js'
import { result } from '../components/Documents.jsx'
import { catalog, isStaff } from './chatData.js'
import { feeSummary } from './programs.js'

const lines = (title, rows) => (rows.length ? `${title}:\n${rows.join('\n')}` : '')
const join = (parts) => parts.filter(Boolean).join('\n\n').slice(0, 11500)

// একটি শ্রেণির ভর্তি তথ্য এক অনুচ্ছেদে
const plan = (db, cls, full) => {
  const f = feeSummary(db, cls)
  if (!f.p) return ''
  const money = `ভর্তি ফি ${f.p.admissionFee}, সেশন ফি ${f.p.sessionFee}, মাসিক বেতন ${f.monthly}, পরীক্ষার ফি মোট ${f.examTotal}, ভর্তির সময় ${f.atAdmission}, বছরে মোট ${f.yearly} টাকা`
  const exams = f.exams.map((e) => `${e.name} ${e.date} (ফি ${e.fee || 'বোর্ড নির্ধারিত'})`).join('; ')
  return `${cls} শ্রেণি: শুরু ${f.p.start}, শেষ ${f.p.end}; ${money}; পরীক্ষা: ${exams}${full ? `; বিষয়: ${f.p.subjects}; বিভাগ: ${f.p.groups.replace(/\n/g, ' | ')}; শিখবে: ${f.p.learning.replace(/\n/g, ', ')}` : ''}`
}

export function publicContext(db, withPlans = true) {
  const s = db.settings
  return join([
    `স্কুল: ${s.name}\nস্লোগান: ${s.tagline}\nপরিচিতি: ${s.about}\nঠিকানা: ${s.address}\nফোন: ${s.phone}\nইমেইল: ${s.email}\nEIIN: ${s.eiin}\nশ্রেণি: ${CLASSES.join(', ')}\nভর্তি: ওয়েবসাইটের "ভর্তি" পাতায় অনলাইনে আবেদন করা যায়\nফলাফল: ওয়েবসাইটের "ফলাফল" পাতায় নিজের আইডি দিয়ে দেখা যায়`,
    withPlans ? lines('ভর্তি, পরীক্ষা ও ফি (তারিখ ও ফি নমুনা)', CLASSES.map((c) => plan(db, c))) : '',
    withPlans ? lines('ভর্তির ধাপ', [...db.admissionSteps].sort((x, y) => x.order - y.order).map((x) => `${x.title}: ${x.text}`)) : '',
    withPlans ? `অনলাইন আবেদন চালু: ${db.admissionPage.open}` : '',
    // একই স্তরের শ্রেণির বিষয় একবারই লেখা হয়
    withPlans ? lines('বিষয় ও শিখন', ['১ম', '৩য়', '৬ষ্ঠ', '৯ম', 'একাদশ'].map((c) => { const p = db.programs.find((x) => x.cls === c); return p ? `${c} থেকে: ${p.subjects}${p.groups ? ` | ${p.groups.replace(/\n/g, ' | ')}` : ''}; শিখবে: ${p.learning.replace(/\n/g, ', ')}` : '' }).filter(Boolean)) : '',
    lines('নোটিশ', db.notices.slice(0, 6).map((n) => `${n.date}: ${n.title} — ${n.body}`)),
    lines('আয়োজন', db.events.slice(0, 6).map((e) => `${e.date}: ${e.title} — ${e.body}`)),
    lines('প্রশ্নোত্তর', db.faqs.map((f) => `${f.q} ${f.a}`)),
  ])
}

function studentData(db, id) {
  const s = db.students.find((x) => x.id === id)
  if (!s) return ''
  const days = Array.from({ length: 30 }, (_, i) => iso(new Date(Date.now() - i * 86400000))).map((d) => [d, statusOf(db, d, s)]).filter(([, st]) => st)
  const dates = (k) => days.filter(([, st]) => st === k).map(([d]) => d)
  const mine = (r) => r.cls === s.cls && (!r.sec || r.sec === s.sec)
  return join([
    `শিক্ষার্থী: ${s.name}, আইডি ${s.id}, শ্রেণি ${s.cls}, শাখা ${s.sec}, রোল ${s.roll}, অভিভাবক ${s.father}`,
    `গত ৩০ দিন: কর্মদিবস ${days.length}, উপস্থিত ${dates('P').length}, দেরি ${dates('L').join(', ') || 'নেই'}, অনুপস্থিত ${dates('A').join(', ') || 'নেই'}`,
    `বেতন: মাসিক ${db.fees[s.cls]} টাকা, পরিশোধিত ${s.paid} মাস, বকেয়া মাস ${MONTHS.slice(s.paid).join(', ') || 'নেই'}, বকেয়া ${(12 - s.paid) * db.fees[s.cls]} টাকা`,
    lines('ফলাফল', db.exams.filter((e) => e.published).map((e) => { const r = result(db, e.id, s); return `${e.name} ${e.year}: ${r.rows.map((x) => `${x.subject} ${x.mark} (${x.grade})`).join(', ')}; মোট ${r.total}; ${!r.complete ? 'অসম্পূর্ণ' : r.fail ? 'অকৃতকার্য' : `জিপিএ ${r.gpa.toFixed(2)}`}` })),
    lines('বেতনের রশিদ', db.payments.filter((p) => p.studentId === s.id).map((p) => `${p.id}: ${p.date}, ${p.months} মাস, ${p.method}, ${p.amount} টাকা`)),
    lines('হোমওয়ার্ক', db.homework.filter(mine).map((h) => `${h.subject}: ${h.task}, জমা ${h.due}`)),
    lines('ক্লাস রুটিন', db.classRoutine.filter(mine).map((r) => `${r.day} ${r.time} ${r.subject} (${r.teacher})`)),
    lines('পরীক্ষার রুটিন', db.examRoutine.filter((r) => r.cls === s.cls).map((r) => `${r.date} ${r.time} ${r.subject}, কক্ষ ${r.room}`)),
  ])
}

export function userContext(db, user) {
  const who = `আজ: ${iso()}\nব্যবহারকারী: ${user.name}, ভূমিকা ${ROLE_NAMES[user.role]}, ইউজারনেম ${user.username}`
  const s = db.students.find((x) => x.id === user.ref)
  if (!isStaff(user.role)) return join([who, studentData(db, user.ref), s && `আগামী শিক্ষাবর্ষের পরিকল্পনা: ${plan(db, s.cls, true)}`, publicContext(db, false)])
  // স্টাফ: রেকর্ড এখানে পাঠানো হয় না, দরকার মতো query টুল দিয়ে আনা হয়
  const me = db.teachers.find((t) => t.id === user.ref)
  return [who, me && `আমার শিক্ষক আইডি ${me.id}, নাম ${me.name}, বিষয় ${me.subject}, মাসিক বেতন ${me.salary} টাকা`, catalog(db, user.role), `স্কুল: ${db.settings.name}`].filter(Boolean).join('\n\n').slice(0, 12000)
}
