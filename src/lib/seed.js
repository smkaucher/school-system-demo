import { hash, iso, bn } from './utils.js'
import { makeProgramData } from './programs.js'

export const CLASSES = ['১ম','২য়','৩য়','৪র্থ','৫ম','৬ষ্ঠ','৭ম','৮ম','৯ম','১০ম','একাদশ','দ্বাদশ']
export const SECTIONS = ['ক','খ','গ']
export const subjectsFor = (cls) => {
  const i = CLASSES.indexOf(cls)
  if (i < 5) return ['বাংলা','ইংরেজি','গণিত','বিজ্ঞান','বাংলাদেশ ও বিশ্বপরিচয়','ধর্ম']
  if (i < 10) return ['বাংলা','ইংরেজি','গণিত','বিজ্ঞান','বাংলাদেশ ও বিশ্বপরিচয়','ধর্ম','আইসিটি']
  return ['বাংলা','ইংরেজি','আইসিটি','পদার্থবিজ্ঞান','রসায়ন','উচ্চতর গণিত']
}

const FIRST = ['রাকিব','সাদিয়া','তানভীর','নুসরাত','ফাহিম','মারিয়া','সাকিব','তাসনিম','আরিফ','সুমাইয়া','ইমরান','জান্নাতুল','নাঈম','রিয়া','মেহেদী','অনন্যা','শাওন','ফারিয়া','রাফি','লামিয়া']
const LAST = ['হাসান','আক্তার','রহমান','ইসলাম','আহমেদ','খাতুন','হোসেন','চৌধুরী','সরকার','দাস','মিয়া','তালুকদার']
const pick = (list, key) => list[hash(key) % list.length]
const person = (k) => `${pick(FIRST, k + 'f')} ${pick(LAST, k + 'l')}`
// ডেমো নম্বর, আসল কারো নয়
const phone = (i) => '01000' + String(100000 + i)

export function makeSeed() {
  const students = []
  let n = 0
  CLASSES.forEach((cls) => SECTIONS.forEach((sec) => {
    for (let roll = 1; roll <= 87; roll++) {
      n++
      const id = String(260000 + n)
      students.push({ id, name: person(id), cls, sec, roll, father: `মোঃ ${pick(FIRST, id + 'd')} ${pick(LAST, id + 'l')}`, phone: phone(n), paid: 12 - [0,0,0,0,1,1,2,3][hash(id + 'pay') % 8] })
    }
  }))
  const subs = ['বাংলা','ইংরেজি','গণিত','বিজ্ঞান','আইসিটি','পদার্থবিজ্ঞান','রসায়ন','ধর্ম']
  const teachers = Array.from({ length: 64 }, (_, i) => ({ id: 'T' + (101 + i), name: person('t' + i), designation: i === 0 ? 'অধ্যক্ষ' : i === 1 ? 'উপাধ্যক্ষ' : i < 20 ? 'প্রভাষক' : 'সহকারী শিক্ষক', subject: subs[i % subs.length], phone: phone(5000 + i), salary: i === 0 ? 65000 : i === 1 ? 52000 : 24000 + (hash('s' + i) % 12) * 1000 }))
  const staff = ['অফিস সহকারী','হিসাব রক্ষক','লাইব্রেরিয়ান','আয়া','নিরাপত্তা কর্মী','পিয়ন','ড্রাইভার','ল্যাব সহকারী'].map((d, i) => ({ id: 'S' + (201 + i), name: person('st' + i), designation: d, phone: phone(6000 + i), salary: 14000 + i * 1200 }))
  const today = new Date()
  const ago = (d) => iso(new Date(today.getTime() - d * 86400000))
  const year = today.getFullYear()

  return {
    version: 1,
    ...makeProgramData(year),
    settings: { name: 'ডেমো স্কুল এন্ড কলেজ', tagline: 'শৃঙ্খলা, জ্ঞান আর মানুষ হওয়ার পাঠ', address: 'ঠিকানা এখানে লিখুন, ঢাকা', phone: '01000000000', email: 'info@example.edu.bd', eiin: '000000', about: 'আমাদের প্রতিষ্ঠানে ১ম থেকে দ্বাদশ শ্রেণি পর্যন্ত পাঠদান করা হয়। নিয়মিত ক্লাস, পরীক্ষা ও অভিভাবকের সাথে যোগাযোগ আমাদের কাজের মূল ভিত্তি।', smsOnAbsent: true, smsBalance: 5000, lateAfter: '08:15' },
    fees: Object.fromEntries(CLASSES.map((c, i) => [c, 500 + i * 80])),
    users: [
      { id: 'u1', username: 'admin@demo.com', password: '123456', role: 'admin', name: 'অ্যাডমিন' },
      { id: 'u2', username: 'accounts@demo.com', password: '123456', role: 'accountant', name: 'হিসাব রক্ষক' },
      { id: 'u3', username: 'teacher@demo.com', password: '123456', role: 'teacher', name: teachers[2].name, ref: teachers[2].id },
      { id: 'u4', username: 'student@demo.com', password: '123456', role: 'student', name: students[2350].name, ref: students[2350].id },
      { id: 'u5', username: 'parent@demo.com', password: '123456', role: 'parent', name: students[2350].father, ref: students[2350].id },
    ],
    students, teachers, staff,
    attendance: {},
    staffAttendance: {},
    exams: [
      { id: 'e1', name: 'অর্ধবার্ষিক পরীক্ষা', year, date: `${year}-06-10`, published: true },
      { id: 'e2', name: 'বার্ষিক পরীক্ষা', year, date: `${year}-11-25`, published: true },
    ],
    marks: {},
    payments: Array.from({ length: 40 }, (_, i) => { const s = students[hash('p' + i) % students.length]; return { id: 'R' + (1000 + i), date: ago(i % 12), studentId: s.id, amount: 500 + CLASSES.indexOf(s.cls) * 80, months: 1, method: ['নগদ','bKash','Nagad','ব্যাংক'][i % 4] } }),
    ledger: [
      { id: 'l1', date: ago(1), type: 'ব্যয়', head: 'বিদ্যুৎ বিল', amount: 18500 },
      { id: 'l2', date: ago(3), type: 'ব্যয়', head: 'স্টেশনারি', amount: 6200 },
      { id: 'l3', date: ago(5), type: 'আয়', head: 'ভর্তি ফরম বিক্রি', amount: 24000 },
    ],
    payroll: [],
    admissions: [
      { id: 'a1', name: 'আদিবা রহমান', father: 'মোঃ কামাল রহমান', phone: phone(7001), cls: '৬ষ্ঠ', date: ago(1), status: 'অপেক্ষমাণ' },
      { id: 'a2', name: 'সামিন হোসেন', father: 'মোঃ জাকির হোসেন', phone: phone(7002), cls: 'একাদশ', date: ago(2), status: 'অপেক্ষমাণ' },
    ],
    inventory: [
      { id: 'i1', item: 'বেঞ্চ', qty: 620, unit: 'টি', location: 'শ্রেণিকক্ষ' },
      { id: 'i2', item: 'কম্পিউটার', qty: 40, unit: 'টি', location: 'আইসিটি ল্যাব' },
      { id: 'i3', item: 'চক ও মার্কার', qty: 35, unit: 'বক্স', location: 'স্টোর' },
    ],
    transport: [
      { id: 'v1', route: 'মিরপুর – ক্যাম্পাস', vehicle: 'বাস ১', driver: 'মোঃ সেলিম', phone: phone(8001), seats: 45, fee: 1200 },
      { id: 'v2', route: 'উত্তরা – ক্যাম্পাস', vehicle: 'বাস ২', driver: 'মোঃ হারুন', phone: phone(8002), seats: 40, fee: 1500 },
    ],
    classRoutine: ['রবি','সোম','মঙ্গল','বুধ','বৃহঃ'].flatMap((day, d) => ['০৮:০০','০৮:৪৫','০৯:৩০','১০:৩০'].map((time, p) => ({ id: `r${d}${p}`, cls: '১০ম', sec: 'ক', day, time, subject: subjectsFor('১০ম')[(d + p) % 7], teacher: teachers[2 + ((d + p) % 7)].name }))),
    examRoutine: subjectsFor('১০ম').map((s, i) => ({ id: 'x' + i, exam: 'প্রাক-নির্বাচনী পরীক্ষা', cls: '১০ম', date: `${year + 1}-02-${String(7 + i).padStart(2, '0')}`, time: '১০:০০', subject: s, room: '২০১' })),
    lessonPlans: [{ id: 'lp1', cls: '১০ম', subject: 'গণিত', topic: 'ত্রিকোণমিতিক অনুপাত', date: ago(0), teacher: teachers[2].name, note: 'উদাহরণ ও অনুশীলনী ৯.১' }],
    lectures: [{ id: 'lc1', cls: '১০ম', subject: 'পদার্থবিজ্ঞান', title: 'গতির সূত্র', link: '', note: 'বইয়ের তৃতীয় অধ্যায় পড়ে আসবে' }],
    homework: [{ id: 'h1', cls: '১০ম', sec: 'ক', subject: 'গণিত', task: 'অনুশীলনী ৯.১ এর ১–১০ নম্বর', due: ago(-2) }, { id: 'h2', cls: '১০ম', sec: 'ক', subject: 'ইংরেজি', task: 'A paragraph on “Winter Morning”', due: ago(-3) }],
    sms: [], emails: [],
    notices: [
      { id: 'n1', date: ago(2), title: `${bn(year + 1)} শিক্ষাবর্ষে ভর্তি আবেদন চলছে`, body: 'অনলাইনে আবেদন করা যাবে। আসন সীমিত।' },
      { id: 'n2', date: ago(6), title: 'বার্ষিক পরীক্ষার ফলাফল প্রকাশিত', body: 'ওয়েবসাইটের ফলাফল পাতায় শিক্ষার্থী আইডি দিয়ে দেখা যাবে।' },
      { id: 'n3', date: ago(10), title: 'শীতকালীন ছুটি', body: 'ছুটির তারিখ অফিস থেকে জেনে নিন।' },
    ],
    events: [{ id: 'ev1', date: `${year + 1}-01-01`, title: 'বই উৎসব', body: 'নতুন বই বিতরণ।' }, { id: 'ev2', date: `${year + 1}-01-25`, title: 'বার্ষিক ক্রীড়া প্রতিযোগিতা', body: 'স্কুল মাঠে সকাল ৯টায়।' }],
    gallery: ['বিজ্ঞান মেলা','বার্ষিক ক্রীড়া','স্বাধীনতা দিবস','লাইব্রেরি','কম্পিউটার ল্যাব','সাংস্কৃতিক অনুষ্ঠান'].map((title, i) => ({ id: 'g' + i, title, url: '' })),
    committee: [{ id: 'm1', name: 'সভাপতির নাম', role: 'সভাপতি, গভর্নিং বডি' }, { id: 'm2', name: teachers[0].name, role: 'অধ্যক্ষ' }, { id: 'm3', name: teachers[1].name, role: 'উপাধ্যক্ষ' }],
    testimonials: [{ id: 'ts1', name: 'একজন অভিভাবক (নমুনা)', text: 'এখানে আপনার প্রতিষ্ঠানের আসল মতামত যোগ করুন।' }],
    faqs: [{ id: 'f1', q: 'ভর্তির আবেদন কীভাবে করব?', a: 'ওয়েবসাইটের ভর্তি পাতায় ফরম পূরণ করে জমা দিন।' }, { id: 'f2', q: 'ফলাফল কোথায় পাব?', a: 'ফলাফল পাতায় শিক্ষার্থী আইডি লিখুন।' }],
    messages: [],
  }
}
