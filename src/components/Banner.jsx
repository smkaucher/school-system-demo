import { lang } from '../i18n/index.js'
import { bn } from '../lib/utils.js'

/* চকবোর্ড ব্যানার — দুই প্যানেলের ড্যাশবোর্ডের শুরু */
export function Banner({ name, detail, children }) {
  const now = new Date()
  const h = now.getHours()
  const greet = h < 12 ? 'সুপ্রভাত' : h < 17 ? 'শুভ অপরাহ্ন' : 'শুভ সন্ধ্যা'
  const date = now.toLocaleDateString(lang === 'en' ? 'en-GB' : 'bn-BD', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  return (
    <header className="banner">
      <div><h1>{greet}, {name}</h1><p>{bn(detail)}</p><p className="date">{date}</p></div>
      {children && <div className="banner-actions">{children}</div>}
    </header>
  )
}
