import { tr } from '../i18n/index.js'
import { LangButton } from './LangButton.jsx'
import { useState } from 'react'
import { NavLink, Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useDB } from '../lib/store.js'
import { useUser, logout, ROLE_NAMES } from '../lib/auth.js'
import { MENU } from '../menu.js'
import { Icon } from './icons.jsx'
import { ChatBot } from './ChatBot.jsx'

/* মেনুর নাম লিখে দ্রুত যেকোনো পাতায় যাওয়া */
function Jump({ links }) {
  const go = useNavigate()
  const [q, setQ] = useState('')
  const found = q.trim() ? links.filter((l) => tr(l.label).toLowerCase().includes(q.trim().toLowerCase())) : []
  const open = (l) => { setQ(''); go(l.to) }
  return (
    <form className="jump" role="search" onSubmit={(e) => { e.preventDefault(); found[0] && open(found[0]) }}>
      <Icon name="search" />
      <input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Escape' && setQ('')} placeholder="পাতা খুঁজুন, যেমন হাজিরা" aria-label="পাতা খুঁজুন" />
      {found.length > 0 && <ul>{found.map((l) => <li key={l.to}><button type="button" onClick={() => open(l)}><Icon name={l.icon} />{l.label}</button></li>)}</ul>}
    </form>
  )
}

/* অ্যাডমিন ও পোর্টাল দুই প্যানেলের একই সাইডবার আর টপবার */
export function Shell({ links, children }) {
  const db = useDB()
  const user = useUser()
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  return (
    <div className="app">
      <aside className={open ? 'side open no-print' : 'side no-print'}>
        <div className="brand"><span className="crest">{tr(db.settings.name)[0]}</span><span>{db.settings.name}</span></div>
        <nav>{links.map((l, i) => (
          <div key={l.to}>
            {l.group && l.group !== links[i - 1]?.group && <p className="group">{l.group}</p>}
            <NavLink to={l.to} end onClick={() => setOpen(false)}><Icon name={l.icon} /><span>{l.label}</span></NavLink>
          </div>
        ))}</nav>
      </aside>
      {open && <div className="scrim no-print" onClick={() => setOpen(false)} />}
      <div className="content">
        <div className="top no-print">
          <button className="btn ghost menu-btn" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="মেনু"><Icon name="menu" /></button>
          <Jump links={links} />
          <LangButton />
          <Link to="/" className="top-link"><Icon name="globe" /><span>ওয়েবসাইট</span></Link>
          <div className="who"><span className="crest">{tr(user.name)[0]}</span><span><b>{user.name}</b><small>{ROLE_NAMES[user.role]}</small></span></div>
          <button className="btn ghost" onClick={logout}><Icon name="logout" /><span>লগআউট</span></button>
        </div>
        <main key={pathname}>{children}</main>
      </div>
      <ChatBot key={user.id} user={user} />
    </div>
  )
}

export default function Layout() {
  const user = useUser()
  const links = MENU.filter((m) => m.roles.includes(user.role)).map((m) => ({ ...m, to: `/app/${m.path}` }))
  return <Shell links={links}><Outlet /></Shell>
}
