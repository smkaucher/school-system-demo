import { useState, useEffect } from 'react'
import { useDB } from '../lib/store.js'
import { bn, taka, MONTHS } from '../lib/utils.js'
import { collectFee } from '../pages/admin/Finance.jsx'
import { Modal } from './ui.jsx'
import { Receipt } from './Documents.jsx'

const METHODS = [
  { id: 'bKash', note: 'মোবাইল ব্যাংকিং', color: '#c2185b' },
  { id: 'Nagad', note: 'মোবাইল ব্যাংকিং', color: '#d9541e' },
  { id: 'SSLCommerz', note: 'কার্ড ও ইন্টারনেট ব্যাংকিং', color: '#1f5fa8' },
]
const STEPS = ['মাস বাছুন', 'মাধ্যম', 'নিশ্চিত করুন']

/* ডেমো পেমেন্ট: কোনো PIN, OTP বা কার্ড নম্বর নেওয়া হয় না */
export function Checkout({ student: s, onClose }) {
  const db = useDB()
  const fee = db.fees[s.cls]
  const [step, setStep] = useState(0)
  const [months, setMonths] = useState(1)
  const [method, setMethod] = useState(METHODS[0].id)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(null)
  const due = 12 - s.paid

  useEffect(() => {
    if (!busy) return
    const t = setTimeout(() => { setDone(collectFee(s.id, months, method)); setBusy(false) }, 1600)
    return () => clearTimeout(t)
  }, [busy])

  if (done) return (
    <Modal title="পেমেন্ট সফল (ডেমো)" onClose={onClose}>
      <div className="success no-print"><svg viewBox="0 0 52 52" width="64" height="64" aria-hidden="true"><circle cx="26" cy="26" r="24" /><path d="M15 27l8 8 15-17" /></svg></div>
      <Receipt payment={done} />
    </Modal>
  )
  return (
    <Modal title="অনলাইনে বেতন (ডেমো)" onClose={onClose}>
      {busy ? <div className="processing" role="status"><i /><p>{method} এর সাথে যোগাযোগ হচ্ছে…</p></div> : <>
        <ol className="steps">{STEPS.map((l, i) => <li key={l} className={i === step ? 'on' : i < step ? 'done' : ''}>{l}</li>)}</ol>
        {step === 0 && <div className="pick months">{Array.from({ length: due }, (_, i) => <button type="button" key={i} aria-pressed={i < months} onClick={() => setMonths(i + 1)}><b>{MONTHS[s.paid + i]}</b><small>{taka(fee)}</small></button>)}</div>}
        {step === 1 && <div className="pick methods">{METHODS.map((m) => <button type="button" key={m.id} aria-pressed={method === m.id} style={{ '--brand': m.color }} onClick={() => setMethod(m.id)}><b>{m.id}</b><small>{m.note}</small></button>)}</div>}
        {step === 2 && <dl className="summary">
          <dt>শিক্ষার্থী</dt><dd>{s.name} ({bn(s.id)})</dd>
          <dt>মাস</dt><dd>{MONTHS.slice(s.paid, s.paid + months).join(', ')}</dd>
          <dt>মাধ্যম</dt><dd>{method}</dd>
          <dt>সার্ভিস চার্জ</dt><dd>{taka(0)}</dd>
        </dl>}
        {step === 2 && <p className="notice">এটি ডেমো, কোনো টাকা কাটবে না। আসল ব্যবস্থায় PIN বা OTP পেমেন্ট প্রতিষ্ঠানের নিজের পাতায় দিতে হয়।</p>}
        <div className="pay-foot">
          <p><small>মোট</small><strong>{taka(months * fee)}</strong></p>
          {step > 0 && <button type="button" className="btn ghost" onClick={() => setStep(step - 1)}>পেছনে</button>}
          {step < 2 ? <button type="button" className="btn" onClick={() => setStep(step + 1)}>পরের ধাপ</button>
            : <button type="button" className="btn accent" onClick={() => setBusy(true)}>{taka(months * fee)} পরিশোধ করুন</button>}
        </div>
      </>}
    </Modal>
  )
}
