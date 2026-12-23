/* স্টাফ প্যানেলের বট এখান থেকে তথ্য খোঁজে। প্রতিবার চলতি ডাটাবেস থেকে পড়ে, তাই নতুন তথ্যও পায়।
   কোন ভূমিকা কোন তালিকা দেখবে তা ROLE_SETS-এ; প্যানেলের মেনুর সাথে মিল রেখে। */
import { statusOf, isWeekend } from './store.js'
import { CLASSES } from './seed.js'
import { iso, MONTHS } from './utils.js'
import { toEnglish } from '../i18n/index.js'
import { result } from '../components/Documents.jsx'

const nameOf = (db, id) => db.students.find((s) => s.id === id)?.name ?? ''
const due = (db, s) => Math.max(0, 12 - s.paid) * db.fees[s.cls]
const basic = (s) => ({ id: s.id, name: s.name, cls: s.cls, sec: s.sec, roll: s.roll })
const omit = (row, ...keys) => Object.fromEntries(Object.entries(row).filter(([k]) => !keys.includes(k)))

// from থেকে to পর্যন্ত সব তারিখ (সর্বোচ্চ এক বছর)
const range = ({ from, to }) => {
  const out = []
  for (let d = new Date(from + 'T12:00'); out.length < 366 && iso(d) <= to; d.setDate(d.getDate() + 1)) out.push(iso(d))
  return out
}
const tally = (days) => {
  const of = (k) => days.filter(([, st]) => st === k).map(([d]) => d)
  const absent = of('A'), late = of('L'), present = of('P')
  return { recordedDays: days.length, present: present.length, absent: absent.length, late: late.length, absentDates: absent.join(' '), lateDates: late.join(' ') }
}

const VIEWS = {
  attendanceHistory: (db, a) => {
    const dates = range(a)
    return db.students.filter((s) => (!a.cls || s.cls === a.cls) && (!a.id || s.id === a.id)).map((s) => ({ ...basic(s), ...tally(dates.map((d) => [d, statusOf(db, d, s)]).filter(([, st]) => st)) }))
  },
  staffAttendance: (db, a) => {
    const dates = range(a)
    return [...db.teachers, ...db.staff].map((p) => ({ id: p.id, name: p.name, type: p.id.startsWith('T') ? 'teacher' : 'staff', designation: p.designation, ...tally(dates.map((d) => [d, db.staffAttendance[d]?.[p.id]]).filter(([, st]) => st)) }))
  },
  students: (db, a, role) => db.students.map((s) => (role === 'teacher' ? basic(s) : { ...basic(s), father: s.father, phone: s.phone, paidMonths: s.paid, dueMonths: 12 - s.paid, dueFrom: MONTHS[s.paid] ?? '', dueTaka: due(db, s) })),
  attendance: (db, a, role) => db.students.map((s) => ({ ...basic(s), date: a.date, status: { P: 'present', A: 'absent', L: 'late', '': 'not-recorded' }[statusOf(db, a.date, s)], ...(role === 'admin' ? { father: s.father, phone: s.phone } : {}) })),
  results: (db, a) => db.students.filter((s) => !a.cls || s.cls === a.cls).map((s) => { const r = result(db, a.exam, s); return { ...basic(s), total: r.total, gpa: r.complete && !r.fail ? Number(r.gpa.toFixed(2)) : 0, outcome: !r.complete ? 'incomplete' : r.fail ? 'fail' : 'pass', ...Object.fromEntries(r.rows.map((x) => [x.subject, x.mark])) } }),
  payments: (db) => db.payments.map((p) => ({ receipt: p.id, date: p.date, studentId: p.studentId, name: nameOf(db, p.studentId), months: p.months, method: p.method, amount: p.amount })),
  feeRates: (db) => CLASSES.map((c) => ({ cls: c, monthlyFee: db.fees[c] })),
  ledger: (db) => db.ledger,
  payroll: (db) => db.payroll.map((p) => ({ ...p, name: [...db.teachers, ...db.staff].find((x) => x.id === p.empId)?.name ?? '' })),
  teachers: (db) => db.teachers,
  staff: (db) => db.staff,
  exams: (db) => db.exams,
  classRoutine: (db) => db.classRoutine,
  examRoutine: (db) => db.examRoutine,
  lessonPlans: (db) => db.lessonPlans,
  lectures: (db) => db.lectures,
  homework: (db) => db.homework,
  admissions: (db) => db.admissions,
  programs: (db) => db.programs.map((p) => ({ ...p, monthlyFee: db.fees[p.cls] })),
  examPlan: (db) => db.examPlan,
  admissionSteps: (db) => db.admissionSteps,
  admissionPage: (db) => [db.admissionPage],
  inventory: (db) => db.inventory,
  transport: (db) => db.transport,
  notices: (db) => db.notices,
  events: (db) => db.events,
  sms: (db) => db.sms,
  emails: (db) => db.emails,
  messages: (db) => db.messages,
  users: (db) => db.users.map((u) => omit(u, 'password')),
  settings: (db) => [db.settings],
  gallery: (db) => db.gallery, committee: (db) => db.committee, testimonials: (db) => db.testimonials, faqs: (db) => db.faqs,
}

const ACADEMIC = ['examPlan', 'students', 'attendance', 'attendanceHistory', 'results', 'exams', 'classRoutine', 'examRoutine', 'lessonPlans', 'lectures', 'homework', 'notices', 'events']
const ROLE_SETS = {
  admin: Object.keys(VIEWS),
  accountant: ['students', 'payments', 'feeRates', 'ledger', 'payroll', 'teachers', 'staff', 'notices', 'events'],
  teacher: ACADEMIC,
}
export const isStaff = (role) => role in ROLE_SETS

// “10”, “class 10”, “১০ম”, “একাদশ” সবই শ্রেণির একই নামে
const toClass = (v) => {
  if (CLASSES.includes(v)) return v
  const n = parseInt(String(v).replace(/[০-৯]/g, (d) => '০১২৩৪৫৬৭৮৯'.indexOf(d)).replace(/^\D+/, ''), 10)
  return CLASSES[n - 1] ?? v
}
const SECS = { a: 'ক', b: 'খ', c: 'গ' }
const clean = (field, v) => (field === 'cls' ? toClass(v) : field === 'sec' ? SECS[String(v).toLowerCase()] ?? v : v)
const text = (v) => `${v} ${toEnglish(String(v))}`.toLowerCase()
const OPS = {
  eq: (x, v) => text(x).split(' ').includes(String(v).toLowerCase()) || String(x).toLowerCase() === String(v).toLowerCase(),
  ne: (x, v) => !OPS.eq(x, v),
  contains: (x, v) => text(x).includes(String(v).toLowerCase()),
  gt: (x, v) => (Number.isNaN(Number(v)) ? String(x) > String(v) : Number(x) > Number(v)),
  lt: (x, v) => (Number.isNaN(Number(v)) ? String(x) < String(v) : Number(x) < Number(v)),
}
OPS.gte = (x, v) => !OPS.lt(x, v)
OPS.lte = (x, v) => !OPS.gt(x, v)
const SUMS = ['fee', 'present', 'absent', 'late', 'dueTaka', 'amount', 'salary', 'qty', 'monthlyFee', 'total', 'dueMonths']
const SHOWN = 20

/* ফেরত: মডেলের জন্য ছোট সারাংশ (info) আর স্ক্রিনে দেখানোর পুরো তালিকা (rows) */
export function runQuery(db, role, args = {}) {
  const { dataset, filters = [], search, groupBy, sort, desc, limit } = args
  if (!ROLE_SETS[role]?.includes(dataset)) return { info: { error: `"${dataset}" is not available. Use one of: ${ROLE_SETS[role]?.join(', ')}` }, rows: [] }
  const clsFilter = filters.find((f) => f.field === 'cls' && (f.op ?? 'eq') === 'eq')
  const a = { date: args.date || iso(), exam: args.exam || [...db.exams].reverse().find((e) => e.published)?.id, cls: clsFilter && toClass(clsFilter.value), id: filters.find((f) => f.field === 'id' && (f.op ?? 'eq') === 'eq')?.value, to: args.to || iso(), from: args.from || iso(new Date(Date.now() - 90 * 86400000)) }
  if (dataset === 'attendance' && isWeekend(a.date) && !db.attendance[a.date]) return { info: { date: a.date, note: 'weekly holiday (Friday/Saturday), no attendance' }, rows: [] }
  let rows = VIEWS[dataset](db, a, role)
  for (const f of filters) {
    const op = OPS[f.op] ?? OPS.eq
    rows = rows.filter((r) => op(r[f.field] ?? '', clean(f.field, f.value)))
  }
  if (search) rows = rows.filter((r) => OPS.contains(Object.values(r).join(' '), search))
  if (sort) rows = [...rows].sort((x, y) => (typeof x[sort] === 'number' ? x[sort] - y[sort] : String(x[sort]).localeCompare(String(y[sort]))) * (desc ? -1 : 1))
  const info = { dataset, matched: rows.length }
  if (dataset === 'attendanceHistory' || dataset === 'staffAttendance') Object.assign(info, { from: a.from, to: a.to })
  if (dataset === 'staffAttendance') info.about = 'only days that were marked in the system are counted'
  if (dataset === 'attendance') info.date = a.date
  if (dataset === 'results') info.exam = db.exams.find((e) => e.id === a.exam)?.name
  const sums = Object.fromEntries(SUMS.filter((k) => typeof rows[0]?.[k] === 'number').map((k) => [k, rows.reduce((t, r) => t + (Number(r[k]) || 0), 0)]))
  if (Object.keys(sums).length) info.sums = sums
  if (groupBy) info.groups = rows.reduce((g, r) => { const k = String(r[groupBy]); g[k] ??= { count: 0 }; g[k].count++; for (const s in sums) g[k][s] = (g[k][s] || 0) + (Number(r[s]) || 0); return g }, {})
  else {
    info.rows = rows.slice(0, Math.min(limit || SHOWN, SHOWN))
    while (info.rows.length > 1 && JSON.stringify(info).length > 5500) info.rows = info.rows.slice(0, Math.floor(info.rows.length * 0.8))
    if (info.rows.length < rows.length) info.note = `only ${info.rows.length} of ${rows.length} rows shown here; the user sees the full list below your answer`
  }
  return { info, rows: groupBy ? [] : rows }
}

export function catalog(db, role) {
  const sample = { date: iso(), exam: db.exams.at(-1)?.id, from: iso(), to: iso() }
  const lines = ROLE_SETS[role].map((name) => {
    const one = name === 'results' ? VIEWS.results({ ...db, students: db.students.slice(-1) }, sample, role) : ['attendance', 'attendanceHistory', 'students'].includes(name) ? VIEWS[name]({ ...db, students: db.students.slice(0, 1) }, sample, role) : VIEWS[name](db, sample, role)
    return `- ${name}: ${one[0] ? Object.keys(one[0]).join(', ') : '(empty)'}`
  })
  return `DATASETS for the query tool (name: fields):\n${lines.join('\n')}\nclass values: ${CLASSES.join(', ')}. section values: ক, খ, গ. attendance status: present, absent, late. For one day use attendance; for counts over weeks or months (how many days absent) use attendanceHistory (students) or staffAttendance (teachers and staff; filter type = teacher or staff) with from and to dates, filtering by id or search for one person. exams: ${db.exams.map((e) => `${e.id}=${e.name} ${e.year}`).join('; ')}. admission status values are Bangla (অপেক্ষমাণ = pending). ledger type: আয় = income, ব্যয় = expense.`
}

/* উত্তরের প্রতিটি আইডি খোঁজা তথ্য বা প্রশ্নে ছিল কিনা; না থাকলে উত্তরটি বানানো */
const IDS = /(?<![\w-])(?:26\d{4}|[TS]\d{3})(?!\d)/g
export const unverifiedIds = (answer, sources) => (answer.match(IDS) ?? []).filter((id) => !sources.includes(id))
