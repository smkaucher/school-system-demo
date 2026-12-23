import { tr } from '../i18n/index.js'
import { useDB, marksOf } from '../lib/store.js'
import { bn, gradeOf, taka, MONTHS } from '../lib/utils.js'

export function result(d, examId, s) {
  const rows = Object.entries(marksOf(d, examId, s)).map(([subject, mark]) => {
    const has = mark !== ''
    const [grade, point] = has ? gradeOf(mark) : ['—', 0]
    return { id: subject, subject, mark: has ? mark : '—', grade, point, has }
  })
  const complete = rows.every((r) => r.has)
  const fail = rows.some((r) => r.has && r.grade === 'F')
  const total = rows.reduce((a, r) => a + (r.has ? r.mark : 0), 0)
  const gpa = !complete || fail ? 0 : rows.reduce((a, r) => a + r.point, 0) / rows.length
  return { rows, total, gpa, fail, complete }
}
export const gpaText = (r) => (!r.complete ? 'অসম্পূর্ণ' : r.fail ? 'অকৃতকার্য' : bn(r.gpa.toFixed(2)))

export function Marksheet({ student: s, examId }) {
  const db = useDB()
  const exam = db.exams.find((e) => e.id === examId)
  const r = result(db, examId, s)
  return (
    <div className="sheet printable">
      <h2>{db.settings.name}</h2>
      <p>{exam.name} {bn(exam.year)} — নম্বরপত্র</p>
      <p>{s.name} (আইডি {bn(s.id)}), শ্রেণি {s.cls}, শাখা {s.sec}, রোল {bn(s.roll)}</p>
      <table><thead><tr><th>বিষয়</th><th>নম্বর</th><th>গ্রেড</th></tr></thead>
        <tbody>{r.rows.map((x) => <tr key={x.id}><td>{x.subject}</td><td>{bn(x.mark)}</td><td>{x.grade}</td></tr>)}</tbody></table>
      <p className="total">মোট {bn(r.total)}, জিপিএ {gpaText(r)}</p>
      <button className="btn no-print" onClick={() => window.print()}>প্রিন্ট করুন</button>
    </div>
  )
}

export function Receipt({ payment: p }) {
  const db = useDB()
  const s = db.students.find((x) => x.id === p.studentId)
  // পুরনো রশিদে মাসের শুরু সেভ করা নেই, তাই শুধু সংখ্যা দেখানো হয়
  const months = p.from === undefined ? `${bn(p.months)} মাস` : MONTHS.slice(p.from, p.from + p.months).join(', ')
  return (
    <div className="sheet receipt printable">
      <h2>{db.settings.name}</h2>
      <p>{db.settings.address}</p>
      <span className="seal">পরিশোধিত</span>
      <dl className="summary">
        <dt>রশিদ নং</dt><dd>{p.id}</dd>
        <dt>তারিখ</dt><dd>{bn(p.date)}</dd>
        <dt>শিক্ষার্থী</dt><dd>{s?.name} ({bn(p.studentId)})</dd>
        <dt>শ্রেণি</dt><dd>{s?.cls} {s?.sec}</dd>
        <dt>বেতনের মাস</dt><dd>{months}</dd>
        <dt>মাধ্যম</dt><dd>{p.method}</dd>
      </dl>
      <p className="total">{taka(p.amount)}</p>
      <button className="btn no-print" onClick={() => window.print()}>প্রিন্ট করুন</button>
    </div>
  )
}

/* Code 39 বারকোড — সাধারণ স্ক্যানারে পড়া যায় */
const C39 = { 0:'nnnwwnwnn',1:'wnnwnnnnw',2:'nnwwnnnnw',3:'wnwwnnnnn',4:'nnnwwnnnw',5:'wnnwwnnnn',6:'nnwwwnnnn',7:'nnnwnnwnw',8:'wnnwnnwnn',9:'nnwwnnwnn','*':'nwnnwnwnn' }
export function Barcode({ value }) {
  let x = 0
  const bars = []
  for (const ch of `*${value}*`) {
    ;[...C39[ch]].forEach((w, i) => {
      const width = w === 'w' ? 3 : 1
      if (i % 2 === 0) bars.push(<rect key={x} x={x} width={width} height="40" />)
      x += width
    })
    x += 1
  }
  return <svg viewBox={`-8 0 ${x + 16} 40`} width="100%" height="44" preserveAspectRatio="none" fill="#000" style={{ background: '#fff' }} role="img" aria-label={`বারকোড ${value}`}>{bars}</svg>
}

export function IdCard({ student: s }) {
  const db = useDB()
  return (
    <div className="idcard printable">
      <b>{db.settings.name}</b>
      <div className="avatar">{tr(s.name)[0]}</div>
      <strong>{s.name}</strong>
      <span>শ্রেণি {s.cls}, শাখা {s.sec}, রোল {bn(s.roll)}</span>
      <span>আইডি {bn(s.id)}</span>
      <Barcode value={s.id} />
      <button className="btn no-print" onClick={() => window.print()}>প্রিন্ট করুন</button>
    </div>
  )
}
