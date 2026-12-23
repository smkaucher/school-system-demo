import { lang } from '../i18n/index.js'
export const bn = (v) => (lang === 'en' ? String(v ?? '') : String(v ?? '').replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d]))
export const taka = (n) => '৳' + bn(Number(n || 0).toLocaleString('en-IN'))
export const iso = (d = new Date()) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
export const MONTHS = ['জানুয়ারি','ফেব্রুয়ারি','মার্চ','এপ্রিল','মে','জুন','জুলাই','আগস্ট','সেপ্টেম্বর','অক্টোবর','নভেম্বর','ডিসেম্বর']
export function hash(s) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15
  return h >>> 0
}
export const gradeOf = (m) => m >= 80 ? ['A+', 5] : m >= 70 ? ['A', 4] : m >= 60 ? ['A-', 3.5] : m >= 50 ? ['B', 3] : m >= 40 ? ['C', 2] : m >= 33 ? ['D', 1] : ['F', 0]
export function downloadFile(name, text, type = 'text/csv') {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob(['\ufeff' + text], { type }))
  a.download = name
  a.click()
  URL.revokeObjectURL(a.href)
}
export function exportCSV(name, cols, rows) {
  const esc = (v) => {
    let s = String(v ?? '')
    if (/^[=+\-@]/.test(s)) s = "'" + s
    return `"${s.replaceAll('"', '""')}"`
  }
  downloadFile(name, [cols.map((c) => esc(c.label)).join(','), ...rows.map((r) => cols.map((c) => esc(r[c.key])).join(','))].join('\n'))
}
