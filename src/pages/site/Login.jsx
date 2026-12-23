import { LangButton } from '../../components/LangButton.jsx'
import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Photo } from '../../components/Photo.jsx'
import { useDB } from '../../lib/store.js'
import { login, loginAs, ROLE_NAMES } from '../../lib/auth.js'

export default function Login() {
  const db = useDB()
  const go = useNavigate()
  const [u, setU] = useState('')
  const [p, setP] = useState('')
  const [err, setErr] = useState('')
  const [open, setOpen] = useState(false)
  const [flipped, setFlipped] = useState(false)
  const enter = (user) => go(['student', 'parent'].includes(user.role) ? '/portal' : '/app')
  const demo = db.users.filter((x) => /^u[1-5]$/.test(x.id)).sort((a, b) => a.id.localeCompare(b.id))
  const typed = u.trim().toLowerCase()
  // পুরো ইউজারনেম বসে থাকলে সব অ্যাকাউন্ট দেখায়, না হলে লেখা অনুযায়ী ছাঁকে
  const options = demo.some((x) => x.username === typed) ? demo : demo.filter((x) => x.username.includes(typed))
  const pick = (x) => { setU(x.username); setP(x.password); setErr(''); setOpen(false) }
  return (
    <div className="login has-bg dark">
      <Photo bg eager name="campus" />
      <div className={flipped ? 'flip flipped' : 'flip'}>
        <form className="panel face" inert={flipped} onSubmit={(e) => { e.preventDefault(); const x = login(u, p); x ? enter(x) : setErr('ইউজারনেম বা পাসওয়ার্ড মিলছে না।') }}>
          <LangButton className="card-lang" />
          <button type="button" className="btn accent corner" onClick={() => { setOpen(false); setFlipped(true) }}>ডেমো লগইন</button>
          <h1>{db.settings.name}</h1>
          <div className="combo" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false) }} onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}>
            <label className="field"><span>ইউজারনেম</span><input value={u} onChange={(e) => { setU(e.target.value); setOpen(true) }} onFocus={() => setOpen(true)} onClick={() => setOpen(true)} required autoComplete="off" /></label>
            {open && options.length > 0 && <ul className="options">{options.map((x) => <li key={x.id}><button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => pick(x)}>{x.username} <small>{ROLE_NAMES[x.role]}</small></button></li>)}</ul>}
          </div>
          <label className="field"><span>পাসওয়ার্ড</span><input type="password" value={p} onChange={(e) => setP(e.target.value)} required autoComplete="current-password" /></label>
          {err && <p className="notice" role="alert">{err}</p>}
          <button className="btn">লগইন করুন</button>
          <Link to="/">ওয়েবসাইটে ফিরুন</Link>
        </form>
        <div className="panel face back" inert={!flipped}>
          <button type="button" className="btn ghost corner" onClick={() => setFlipped(false)}>ফিরে যান</button>
          <h2>ডেমো লগইন</h2>
          <p>যে অ্যাকাউন্টে ঢুকতে চান, সেটিতে এক ক্লিক করুন।</p>
          <div className="demo">{demo.map((x) => <button type="button" className="btn ghost" key={x.id} onClick={() => { loginAs(x); enter(x) }}>{ROLE_NAMES[x.role]} <small>{x.username}</small></button>)}</div>
        </div>
      </div>
    </div>
  )
}
