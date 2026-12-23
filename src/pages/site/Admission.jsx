import { useState } from 'react'
import { useDB, addRow } from '../../lib/store.js'
import { CLASSES } from '../../lib/seed.js'
import { feeSummary } from '../../lib/programs.js'
import { bn, taka, iso, MONTHS } from '../../lib/utils.js'
import { Form } from '../../components/ui.jsx'
import { PageBanner } from '../../components/Photo.jsx'

const day = (d) => `${bn(Number(d.slice(8)))} ${MONTHS[Number(d.slice(5, 7)) - 1]}, ${bn(d.slice(0, 4))}`
const list = (s) => String(s || '').split(/,\s*/).filter(Boolean)

export default function Admission() {
  const db = useDB()
  const [cls, setCls] = useState('৬ষ্ঠ')
  const [done, setDone] = useState(false)
  const { p, exams, monthly, examTotal, atAdmission, yearly } = feeSummary(db, cls)
  return (
    <>
      <PageBanner photo="classroom" title={db.admissionPage.title} />
      <section className="adm">
        <h2>কোন শ্রেণিতে ভর্তি হতে চান?</h2>
        <div className="classes" role="group" aria-label="শ্রেণি বাছাই">{CLASSES.map((c) => <button type="button" key={c} aria-pressed={c === cls} onClick={() => setCls(c)}>{c}</button>)}</div>

        {!p ? <p className="notice">এই শ্রেণির তথ্য এখনো যোগ করা হয়নি। অফিসে যোগাযোগ করুন।</p> : <>
          <dl className="keyfacts">
            <div><dt>ক্লাস শুরু</dt><dd>{day(p.start)}</dd></div>
            <div><dt>শিক্ষাবর্ষ শেষ</dt><dd>{day(p.end)}</dd></div>
            <div><dt>মাসিক বেতন</dt><dd>{taka(monthly)}</dd></div>
            <div><dt>ভর্তির সময় লাগবে</dt><dd>{taka(atAdmission)}</dd></div>
          </dl>

          <div className="adm-cols">
            <article className="panel">
              <h3>কী কী বিষয় পড়ানো হবে</h3>
              <ul className="chips">{list(p.subjects).map((s) => <li key={s}>{s}</li>)}</ul>
              {p.groups && <><h3>বিভাগভিত্তিক বিষয়</h3>{p.groups.split('\n').map((line) => { const [g, subs] = line.split(':'); return <div className="group-row" key={g}><b>{g}</b><ul className="chips">{list(subs).map((s) => <li key={s}>{s}</li>)}</ul></div> })}</>}
            </article>
            <article className="panel">
              <h3>কী কী শিখবে</h3>
              <ul className="learn">{p.learning.split('\n').map((l) => <li key={l}>{l}</li>)}</ul>
            </article>
          </div>

          <div className="adm-cols">
            <article className="panel">
              <h3>পরীক্ষার সময়সূচি ও ফি</h3>
              <ol className="timeline">{exams.map((e) => <li key={e.id}><time>{day(e.date)}</time><b>{e.name}</b><span>{Number(e.fee) ? taka(e.fee) : 'বোর্ড নির্ধারিত'}</span>{e.note && <small>{e.note}</small>}</li>)}</ol>
            </article>
            <article className="panel">
              <h3>সারা বছরের খরচ</h3>
              <table className="costs"><tbody>
                <tr><td>ভর্তি ফি (একবার)</td><td>{taka(p.admissionFee)}</td></tr>
                <tr><td>সেশন ফি (বছরে একবার)</td><td>{taka(p.sessionFee)}</td></tr>
                <tr><td>বেতন (১২ মাস)</td><td>{taka(monthly * 12)}</td></tr>
                <tr><td>পরীক্ষার ফি</td><td>{taka(examTotal)}</td></tr>
                <tr className="sum"><td>মোট</td><td>{taka(yearly)}</td></tr>
              </tbody></table>
              {db.admissionPage.note && <p><small>{db.admissionPage.note}</small></p>}
            </article>
          </div>
        </>}

        <h2>সব শ্রেণির খরচ এক নজরে</h2>
        <div className="table-wrap"><table>
          <thead><tr><th>শ্রেণি</th><th>ভর্তি ফি</th><th>মাসিক বেতন</th><th>পরীক্ষার ফি</th><th>বছরে মোট</th></tr></thead>
          <tbody>{CLASSES.map((c) => { const f = feeSummary(db, c); return f.p && <tr key={c}><td><button type="button" className="link" onClick={() => { setCls(c); document.querySelector('.classes').scrollIntoView({ block: 'center' }) }}>{c}</button></td><td>{taka(f.p.admissionFee)}</td><td>{taka(f.monthly)}</td><td>{taka(f.examTotal)}</td><td>{taka(f.yearly)}</td></tr> })}</tbody>
        </table></div>

        <h2>কীভাবে ভর্তি হবেন</h2>
        <ol className="steps-row">{[...db.admissionSteps].sort((x, y) => x.order - y.order).map((st) => <li key={st.id}><b>{st.title}</b>{st.text}</li>)}</ol>

        <div className="panel apply">
          <h2>ভর্তির আবেদন</h2>
          {db.admissionPage.open === 'না' ? <p className="notice">অনলাইন আবেদন এখন বন্ধ আছে। অফিসে যোগাযোগ করুন।</p>
            : done ? <><p className="notice" role="status">আবেদন জমা হয়েছে। অফিস থেকে যোগাযোগ করা হবে।</p><button type="button" className="btn" onClick={() => setDone(false)}>আরেকটি আবেদন</button></>
            : <Form key={cls} initial={{ cls }} submit="আবেদন জমা দিন" fields={[{ key: 'name', label: 'শিক্ষার্থীর নাম' }, { key: 'father', label: 'অভিভাবকের নাম' }, { key: 'phone', label: 'মোবাইল', type: 'tel' }, { key: 'cls', label: 'কোন শ্রেণিতে', options: CLASSES }]}
              onSubmit={(v) => { addRow('admissions', { ...v, date: iso(), status: 'অপেক্ষমাণ' }); setDone(true) }} />}
        </div>
      </section>
    </>
  )
}
