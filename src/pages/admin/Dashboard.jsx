import { Link } from 'react-router-dom'
import { useDB, statusOf, isWeekend } from '../../lib/store.js'
import { CLASSES } from '../../lib/seed.js'
import { bn, taka, iso } from '../../lib/utils.js'
import { useUser } from '../../lib/auth.js'
import { Stat } from '../../components/ui.jsx'
import { Banner } from '../../components/Banner.jsx'
import { Icon } from '../../components/icons.jsx'
import { MENU } from '../../menu.js'

export function workingDay() {
  const d = new Date()
  while (isWeekend(iso(d))) d.setDate(d.getDate() - 1)
  return iso(d)
}

export default function Dashboard() {
  const db = useDB()
  const user = useUser()
  const date = workingDay()
  const rows = CLASSES.map((c) => {
    const list = db.students.filter((s) => s.cls === c)
    const present = list.filter((s) => ['P', 'L'].includes(statusOf(db, date, s))).length
    return { c, total: list.length, present }
  })
  const present = rows.reduce((a, r) => a + r.present, 0)
  const due = db.students.reduce((a, s) => a + Math.max(0, 12 - s.paid) * db.fees[s.cls], 0)
  const collected = db.payments.filter((p) => p.date === iso()).reduce((a, p) => a + p.amount, 0)
  const money = user.role !== 'teacher'
  const quick = ['attendance', 'fees', 'students', 'results', 'messaging'].map((p) => MENU.find((m) => m.path === p)).filter((m) => m.roles.includes(user.role))
  const methods = Object.entries(db.payments.reduce((a, p) => ({ ...a, [p.method]: (a[p.method] || 0) + p.amount }), {})).sort((a, b) => b[1] - a[1])
  const top = methods[0]?.[1] || 1
  return (
    <section>
      <Banner name={user.name} detail={`আজ পর্যন্ত ${db.students.length} জন শিক্ষার্থীর মধ্যে উপস্থিত ${present} জন`} />
      <nav className="quick" aria-label="দ্রুত কাজ">{quick.map((m) => <Link key={m.path} to={`/app/${m.path}`}><Icon name={m.icon} size={22} />{m.label}</Link>)}</nav>
      <div className="stats">
        <Stat icon="users" label="মোট শিক্ষার্থী" value={bn(db.students.length)} />
        <Stat icon="user" label="শিক্ষক ও স্টাফ" value={bn(db.teachers.length + db.staff.length)} />
        <Stat icon="check" label="উপস্থিত" value={bn(present)} note={`${bn(date)} তারিখে`} />
        {money && <Stat icon="wallet" tone="gold" label="আজকের আদায়" value={taka(collected)} />}
        {money && <Stat icon="bell" tone="red" label="মোট বকেয়া বেতন" value={taka(due)} />}
        <Stat icon="mail" label="SMS ব্যালেন্স" value={bn(db.settings.smsBalance)} />
      </div>
      <div className="two">
        <div className="panel">
          <h2>শ্রেণিভিত্তিক উপস্থিতি</h2>
          {rows.map((r) => <div className="bar-row" key={r.c}><span>{r.c}</span><div className="bar"><i style={{ width: `${(100 * r.present) / (r.total || 1)}%` }} /></div><span>{bn(r.present)}/{bn(r.total)}</span></div>)}
        </div>
        <div>
          {money && <div className="panel">
            <h2>কোন মাধ্যমে কত আদায়</h2>
            {methods.map(([m, v]) => <div className="bar-row money" key={m}><span>{m}</span><div className="bar"><i style={{ width: `${(100 * v) / top}%` }} /></div><span>{taka(v)}</span></div>)}
          </div>}
          <div className="panel">
            <h2>সাম্প্রতিক নোটিশ</h2>
            {db.notices.slice(0, 4).map((n) => <p className="note" key={n.id}><b>{n.title}</b><small>{bn(n.date)}</small></p>)}
            {user.role === 'admin' && <Link to="/app/admissions">অপেক্ষমাণ ভর্তি আবেদন: {`${bn(db.admissions.filter((a) => a.status === 'অপেক্ষমাণ').length)}টি`}</Link>}
          </div>
        </div>
      </div>
    </section>
  )
}
