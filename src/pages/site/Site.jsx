import { useState, useRef, useEffect } from 'react'
import { tr } from '../../i18n/index.js'
import { ChatBot } from '../../components/ChatBot.jsx'
import { LangButton } from '../../components/LangButton.jsx'
import { NavLink, Link, Routes, Route, useLocation } from 'react-router-dom'
import { useDB, addRow } from '../../lib/store.js'
import { CLASSES, subjectsFor } from '../../lib/seed.js'
import { bn, iso } from '../../lib/utils.js'
import { Form } from '../../components/ui.jsx'
import Admission from './Admission.jsx'
import { Marksheet } from '../../components/Documents.jsx'
import { Icon } from '../../components/icons.jsx'
import { Photo, PageBanner } from '../../components/Photo.jsx'

const List = ({ items }) => items.map((n) => <article className="entry" key={n.id}><time>{bn(n.date)}</time><div><h3>{n.title}</h3><p>{n.body}</p></div></article>)

const LEVELS = [['প্রাথমিক', '১ম থেকে ৫ম শ্রেণি', '৫ম', 'campus'], ['মাধ্যমিক', '৬ষ্ঠ থেকে ১০ম শ্রেণি', '১০ম', 'classroom'], ['উচ্চ মাধ্যমিক', 'একাদশ ও দ্বাদশ শ্রেণি', 'একাদশ', 'assembly']]
const LIFE = [['assembly', 'প্রাত্যহিক সমাবেশ'], ['classroom', 'শ্রেণিকক্ষে পাঠদান'], ['playground', 'খেলার মাঠ'], ['campus', 'টিফিনের ফাঁকে ক্যাম্পাস']]
const FACILITIES = [['book', 'লাইব্রেরি', 'পাঠ্যবইয়ের বাইরেও পড়ার সুযোগ।'], ['card', 'কম্পিউটার ল্যাব', 'আইসিটি ক্লাসে হাতে-কলমে অনুশীলন।'], ['award', 'ক্রীড়া ও সংস্কৃতি', 'বার্ষিক ক্রীড়া, জাতীয় দিবস ও সাংস্কৃতিক অনুষ্ঠান।'], ['bus', 'পরিবহন', 'নির্দিষ্ট রুটে স্কুল বাস।'], ['check', 'ডিজিটাল হাজিরা', 'অনুপস্থিত থাকলে অভিভাবকের কাছে SMS।'], ['wallet', 'অনলাইন পোর্টাল', 'ফলাফল, রুটিন ও বেতনের হিসাব এক জায়গায়।']]

/* ভিডিও হিরো: শব্দ ছাড়া চলে, চাইলে থামানো বা শব্দ চালু করা যায় */
function VideoHero() {
  const db = useDB()
  const ref = useRef()
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const [playing, setPlaying] = useState(!still)
  const [muted, setMuted] = useState(true)
  const toggle = () => { const v = ref.current; v.paused ? v.play() : v.pause() }
  return (
    <section className="vhero">
      <video ref={ref} src={`${import.meta.env.BASE_URL}hero.mp4`} autoPlay={!still} muted={muted} loop playsInline preload="auto" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} aria-label="স্কুলের গেট ও ক্যাম্পাসের ভিডিও" />
      <div className="vhero-text">
        <h1>{db.settings.name}</h1>
        <p>{db.settings.tagline}</p>
        <div className="actions"><Link className="btn accent" to="/admission">ভর্তির আবেদন করুন</Link><Link className="btn light" to="/result">ফলাফল দেখুন</Link></div>
      </div>
      <div className="vhero-controls">
        <button type="button" onClick={toggle}>{playing ? 'ভিডিও থামান' : 'ভিডিও চালান'}</button>
        <button type="button" aria-pressed={!muted} onClick={() => setMuted(!muted)}>{muted ? 'শব্দ চালু করুন' : 'শব্দ বন্ধ করুন'}</button>
      </div>
    </section>
  )
}

function Home() {
  const db = useDB()
  const principal = db.committee.find((m) => m.role === 'অধ্যক্ষ')
  const shortcuts = [['/admission', 'inbox', 'অনলাইন ভর্তি', 'ঘরে বসে আবেদন'], ['/result', 'award', 'ফলাফল', 'আইডি দিয়ে খুঁজুন'], ['/notices', 'bell', 'নোটিশ', 'সর্বশেষ খবর'], ['/login', 'user', 'পোর্টাল লগইন', 'শিক্ষার্থী ও অভিভাবক']]
  return (
    <>
      <VideoHero />
      <nav className="shortcuts" aria-label="দ্রুত লিংক">{shortcuts.map(([to, icon, t, d]) => <Link key={to} to={to}><Icon name={icon} size={28} /><span><b>{t}</b><small>{d}</small></span></Link>)}</nav>

      <section className="band split">
        <div><h2>আমাদের প্রতিষ্ঠান</h2><p>{db.settings.about}</p><Link className="btn ghost" to="/about">বিস্তারিত পরিচিতি</Link><figure className="framed"><Photo name="classroom" alt="শ্রেণিকক্ষে শিক্ষক পড়াচ্ছেন" /></figure></div>
        <figure className="message">
          <blockquote>প্রতিটি শিক্ষার্থী যেন জ্ঞান, শৃঙ্খলা আর মানবিকতায় বেড়ে ওঠে, সেটাই আমাদের লক্ষ্য। অভিভাবকদের সাথে নিয়ে আমরা এই পথ চলতে চাই। (নমুনা বাণী)</blockquote>
          {principal && <figcaption><span className="crest">{tr(principal.name)[0]}</span><span><b>{principal.name}</b><small>অধ্যক্ষ</small></span></figcaption>}
        </figure>
      </section>

      <div className="has-bg dark"><Photo bg name="assembly" /><dl className="numbers"><div><dt>শিক্ষার্থী</dt><dd>{bn(db.students.length)}</dd></div><div><dt>শিক্ষক</dt><dd>{bn(db.teachers.length)}</dd></div><div><dt>শ্রেণি</dt><dd>{`${bn(CLASSES.length)}টি`}</dd></div><div><dt>EIIN</dt><dd>{bn(db.settings.eiin)}</dd></div></dl></div>

      <section className="band"><h2>শিক্ষা কার্যক্রম</h2>
        <div className="levels">{LEVELS.map(([t, range, cls, photo]) => <article key={t}><Photo name={photo} /><div><h3>{t}</h3><p>{range}</p><ul>{subjectsFor(cls).map((x) => <li key={x}>{x}</li>)}</ul></div></article>)}</div>
      </section>

      <section className="band"><div className="head"><h2>ক্যাম্পাস জীবন</h2><Link to="/gallery">সব ছবি দেখুন</Link></div>
        <div className="mosaic">{LIFE.map(([photo, label]) => <figure key={photo}><Photo name={photo} alt={label} /><figcaption>{label}</figcaption></figure>)}</div>
      </section>

      <section className="band has-bg dark"><Photo bg name="playground" /><h2>সুযোগ-সুবিধা</h2>
        <div className="facilities">{FACILITIES.map(([icon, t, d]) => <div key={t}><Icon name={icon} size={30} /><h3>{t}</h3><p>{d}</p></div>)}</div>
      </section>

      <section className="band split">
        <div className="board"><h2>নোটিশ বোর্ড</h2>{db.notices.slice(0, 4).map((n) => <p key={n.id}><time>{bn(n.date)}</time>{n.title}</p>)}<Link to="/notices">সব নোটিশ</Link></div>
        <div><h2>আসন্ন আয়োজন</h2><List items={db.events} /></div>
      </section>

      <section className="band tint"><h2>অভিভাবকদের মতামত</h2>{db.testimonials.map((t) => <blockquote key={t.id}><p>{t.text}</p><cite>{t.name}</cite></blockquote>)}</section>

      <section className="cta has-bg dark"><Photo bg name="campus" /><div><h2>ভর্তি আবেদন চলছে</h2><p>অনলাইনে ফরম পূরণ করুন, অফিস থেকে যোগাযোগ করা হবে।</p></div><Link className="btn accent" to="/admission">আবেদন করুন</Link></section>
    </>
  )
}
function About() {
  const db = useDB()
  return <>
    <PageBanner photo="assembly" title="প্রতিষ্ঠান পরিচিতি" />
    <section className="site-sec split"><p>{db.settings.about}</p><figure className="framed"><Photo name="campus" alt="স্কুল ক্যাম্পাস" /></figure></section>
    <section className="site-sec"><h2>পরিচালনা পর্ষদ</h2><div className="people">{db.committee.map((m) => <div key={m.id}><div className="avatar">{tr(m.name)[0]}</div><b>{m.name}</b><span>{m.role}</span></div>)}</div></section>
    <section className="site-sec"><h2>শিক্ষকমণ্ডলী</h2><div className="people">{db.teachers.slice(0, 16).map((m) => <div key={m.id}><div className="avatar">{tr(m.name)[0]}</div><b>{m.name}</b><span>{m.designation}, {m.subject}</span></div>)}</div></section>
  </>
}
function Notices() {
  const db = useDB()
  return <><PageBanner photo="campus" title="নোটিশ ও খবর" /><section className="site-sec"><List items={db.notices} /><h2>ইভেন্ট</h2><List items={db.events} /></section></>
}
function Gallery() {
  const db = useDB()
  const photos = [...LIFE.map(([name, title]) => ({ id: name, name, title })), ...db.gallery.filter((g) => g.url)]
  return <><PageBanner photo="playground" title="ফটো গ্যালারি" /><section className="site-sec"><div className="gallery">{photos.map((g) => <figure key={g.id}>{g.name ? <Photo name={g.name} alt={g.title} /> : <img src={g.url} alt={g.title} />}<figcaption>{g.title}</figcaption></figure>)}</div></section></>
}
function Result() {
  const db = useDB()
  const [q, setQ] = useState(null)
  const exams = db.exams.filter((e) => e.published)
  const s = q && db.students.find((x) => x.id === q.id.trim())
  const exam = q && exams.find((e) => `${e.name} ${e.year}` === q.exam)
  return <><PageBanner photo="assembly" title="ফলাফল" /><section className="site-sec narrow"><p>পরীক্ষা করতে আইডি 262351 লিখতে পারেন।</p>
    <Form submit="ফলাফল দেখুন" onSubmit={setQ} fields={[{ key: 'exam', label: 'পরীক্ষা', options: exams.map((e) => `${e.name} ${e.year}`) }, { key: 'id', label: 'শিক্ষার্থী আইডি' }]} />
    {q && (s && exam ? <Marksheet student={s} examId={exam.id} /> : <p className="notice">এই আইডিতে কোনো ফলাফল পাওয়া যায়নি। আইডি ইংরেজি অঙ্কে লিখুন।</p>)}
  </section></>
}
function Contact() {
  const db = useDB()
  const [n, setN] = useState(0)
  return <><PageBanner photo="campus" title="যোগাযোগ" /><section className="site-sec narrow"><p>{db.settings.address}<br />ফোন: {db.settings.phone}<br />ইমেইল: {db.settings.email}</p>
    <Form key={n} submit="বার্তা পাঠান" fields={[{ key: 'name', label: 'নাম' }, { key: 'phone', label: 'মোবাইল', type: 'tel' }, { key: 'text', label: 'বার্তা', type: 'textarea' }]} onSubmit={(v) => { addRow('messages', { ...v, date: iso() }); setN(n + 1) }} />
    {n > 0 && <p className="notice" role="status">বার্তা পাঠানো হয়েছে।</p>}
    <h2>সচরাচর প্রশ্ন</h2>{db.faqs.map((f) => <details key={f.id}><summary>{f.q}</summary><p>{f.a}</p></details>)}
  </section></>
}

export default function Site() {
  const db = useDB()
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  const links = [['/', 'হোম'], ['/about', 'পরিচিতি'], ['/notices', 'নোটিশ'], ['/gallery', 'গ্যালারি'], ['/admission', 'ভর্তি'], ['/result', 'ফলাফল'], ['/contact', 'যোগাযোগ']]
  const { phone, email, eiin, address, name, tagline } = db.settings
  return (
    <div className="site">
      <header className={scrolled || open ? 'site-header solid no-print' : 'site-header no-print'}>
      <div className="topbar"><span>ফোন: {bn(phone)}</span><span>ইমেইল: {email}</span><span>EIIN: {bn(eiin)}</span></div>
      <nav className="site-nav">
        <Link to="/" className="brand"><span className="crest">{tr(name)[0]}</span><span>{name}</span></Link>
        <button type="button" className="btn ghost site-menu" aria-expanded={open} aria-label="মেনু" onClick={() => setOpen(!open)}><Icon name="menu" /></button>
        <div className={open ? 'open' : ''} onClick={() => setOpen(false)}>{links.map(([to, l]) => <NavLink key={to} to={to} end>{l}</NavLink>)}<LangButton /><Link className="btn accent" to="/login">লগইন</Link></div>
      </nav>
      </header>
      <main key={pathname}><Routes><Route index element={<Home />} /><Route path="about" element={<About />} /><Route path="notices" element={<Notices />} /><Route path="gallery" element={<Gallery />} /><Route path="admission" element={<Admission />} /><Route path="result" element={<Result />} /><Route path="contact" element={<Contact />} /><Route path="*" element={<Home />} /></Routes></main>
      <ChatBot />
      <footer className="no-print">
        <div><h3>{name}</h3><p>{tagline}</p></div>
        <div><h3>লিংক</h3>{links.slice(1).map(([to, l]) => <Link key={to} to={to}>{l}</Link>)}</div>
        <div><h3>যোগাযোগ</h3><p>{address}<br />{bn(phone)}<br />{email}</p></div>
      </footer>
    </div>
  )
}
