import dict from './dict.js'

export const lang = localStorage.getItem('school-demo-lang') === 'en' ? 'en' : 'bn'
export const toggleLang = () => { localStorage.setItem('school-demo-lang', lang === 'en' ? 'bn' : 'en'); location.reload() }

const map = new Map(dict.trim().split('\n').map((line) => { const i = line.indexOf('='); return [line.slice(0, i), line.slice(i + 1)] }))
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
// বাংলা অক্ষরের মাঝখান থেকে শব্দ কাটা ঠেকাতে দুই পাশে সীমা (অঙ্ক বাদে)
const L = '[\\u0980-\\u09e3]'
const words = new RegExp(`(?<!${L})(?:${[...map.keys()].sort((a, b) => b.length - a.length).map(escape).join('|')})(?!${L})`, 'g')
const N = '([\\d০-৯,]+)'
// সংখ্যা বসানো বাক্যে ইংরেজির শব্দক্রম আলাদা
const patterns = [
  [`আজ পর্যন্ত ${N} জন শিক্ষার্থীর মধ্যে উপস্থিত ${N} জন`, 'Present today: $2 of $1 students'],
  [`মোট ${N} কর্মদিবসে`, 'of $1 working days'],
  [`${N} জন অভিভাবককে বকেয়ার SMS পাঠাবেন\\? \\(ডেমো\\)`, 'Send a dues SMS to $1 guardians? (demo)'],
  [`${N}টি SMS গেছে \\(ডেমো\\)`, '$1 SMS sent (demo)'],
  [`${N} জনের বেতন ${N} টাকা পরিশোধিত হিসেবে লিখবেন\\?`, 'Record salary for $1 people, $2 Taka, as paid?'],
  [`${N} জনকে পাঠাবেন\\? \\(ডেমো\\)`, 'Send to $1 people? (demo)'],
  [`([\\d০-৯-]+) তারিখে`, 'on $1'],
  // সংখ্যার পরের “টি” ইংরেজিতে লাগে না (একা থাকলে ইনভেন্টরির একক)
  [`([\\d০-৯])টি(?![\\u0980-\\u09e3])`, '$1'],
].map(([a, b]) => [new RegExp(a, 'g'), b])

export const tr = (s) => (lang === 'en' ? toEnglish(s) : s)
export function toEnglish(s) {
  if (typeof s !== 'string' || !/[\u0980-\u09ff৳]/.test(s)) return s
  for (const [a, b] of patterns) s = s.replace(a, b)
  return s.replace(words, (w) => map.get(w))
    .replace(/[০-৯]/g, (d) => '০১২৩৪৫৬৭৮৯'.indexOf(d))
    .replace(/।/g, '.')
}

if (lang === 'en') {
  globalThis.__tr = tr
  const { alert, confirm } = window
  window.alert = (m) => alert.call(window, tr(m))
  window.confirm = (m) => confirm.call(window, tr(m))
}
document.documentElement.lang = lang
document.title = tr(document.title)
