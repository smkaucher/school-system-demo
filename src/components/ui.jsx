import { tr } from '../i18n/index.js'
import { useState, useEffect } from 'react'
import { Icon } from './icons.jsx'
import { useDB, addRow, saveRow, removeRow } from '../lib/store.js'
import { CLASSES, SECTIONS } from '../lib/seed.js'
import { bn, exportCSV } from '../lib/utils.js'

export function PageHead({ title, children }) {
  return <header className="page-head"><h1>{title}</h1><div className="actions">{children}</div></header>
}
export const Stat = ({ label, value, note, icon, tone = '' }) => <div className={`stat ${tone}`}>{icon && <i><Icon name={icon} size={22} /></i>}<span>{label}</span><strong>{value}</strong>{note && <small>{note}</small>}</div>

export function Modal({ title, onClose, children }) {
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head"><h2>{title}</h2><button className="btn ghost no-print" onClick={onClose}>বন্ধ করুন</button></div>
        {children}
      </div>
    </div>
  )
}

export function Field({ f, value, onChange }) {
  const props = { value: value ?? '', onChange: (e) => onChange(f.type === 'number' ? (e.target.value === '' ? '' : Number(e.target.value)) : e.target.value), required: f.required !== false }
  return (
    <label className={f.type === 'textarea' ? 'field wide' : 'field'}>
      <span>{f.label}</span>
      {f.options ? <select {...props}><option value="">বাছাই করুন</option>{f.options.map((o) => <option key={o} value={o}>{o}</option>)}</select>
        : f.type === 'textarea' ? <textarea rows="3" {...props} />
          : <input type={f.type || 'text'} {...props} />}
    </label>
  )
}

export function Form({ fields, initial = {}, onSubmit, submit = 'সেভ করুন' }) {
  const [v, setV] = useState(initial)
  return (
    <form className="form-grid" onSubmit={(e) => { e.preventDefault(); onSubmit(v); }}>
      {fields.map((f) => <Field key={f.key} f={f} value={v[f.key]} onChange={(x) => setV({ ...v, [f.key]: x })} />)}
      <div className="wide"><button className="btn">{submit}</button></div>
    </form>
  )
}

export function Table({ cols, rows, actions, pageSize = 15, empty = 'কোনো তথ্য নেই।' }) {
  const [page, setPage] = useState(0)
  const pages = Math.max(1, Math.ceil(rows.length / pageSize))
  const p = Math.min(page, pages - 1)
  return (
    <>
      <div className="table-wrap">
        <table>
          <thead><tr>{cols.map((c) => <th key={c.key}>{c.label}</th>)}{actions && <th className="no-print">কাজ</th>}</tr></thead>
          <tbody>
            {rows.slice(p * pageSize, (p + 1) * pageSize).map((r, i) => (
              <tr key={r.id ?? i}>
                {cols.map((c) => <td key={c.key}>{c.render ? c.render(r) : typeof r[c.key] === 'number' ? bn(r[c.key]) : r[c.key]}</td>)}
                {actions && <td className="row-actions no-print">{actions(r)}</td>}
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={cols.length + 1} className="empty">{empty}</td></tr>}
          </tbody>
        </table>
      </div>
      {pages > 1 && <div className="pager no-print">
        <button className="btn ghost" disabled={!p} onClick={() => setPage(p - 1)}>আগের</button>
        <span>পাতা {bn(p + 1)} / {bn(pages)} (মোট {bn(rows.length)})</span>
        <button className="btn ghost" disabled={p >= pages - 1} onClick={() => setPage(p + 1)}>পরের</button>
      </div>}
    </>
  )
}

/* যেকোনো তালিকার যোগ, সম্পাদনা, মুছে ফেলা, খোঁজা ও CSV */
export function Crud({ title, table, fields, cols, canEdit = true, extra, keep = [], prepare = (r) => r, save }) {
  const db = useDB()
  const [edit, setEdit] = useState(null)
  const [q, setQ] = useState('')
  const columns = cols || fields
  const rows = db[table].filter((r) => !q || `${Object.values(r).join(' ')} ${tr(Object.values(r).join(' '))}`.toLowerCase().includes(q.toLowerCase()))
  return (
    <section>
      <PageHead title={title}>
        <input className="search" placeholder="খুঁজুন" aria-label="খুঁজুন" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn ghost" onClick={() => exportCSV(table + '.csv', columns, rows)}>CSV নামান</button>
        {canEdit && <button className="btn" onClick={() => setEdit({})}>নতুন যোগ করুন</button>}
      </PageHead>
      {extra}
      <Table cols={columns} rows={rows} actions={canEdit && ((r) => <>
        <button className="link" onClick={() => setEdit(r)}>সম্পাদনা</button>
        {!keep.includes(r.id) && <button className="link danger" onClick={() => confirm('মুছে ফেলবেন?') && removeRow(table, r.id)}>মুছুন</button>}
      </>)} />
      {edit && <Modal title={edit.id ? 'সম্পাদনা' : 'নতুন যোগ করুন'} onClose={() => setEdit(null)}>
        <Form fields={fields} initial={prepare(edit)} onSubmit={(v) => { if (save) { if (save(v) === false) return } else if (edit.id) saveRow(table, v); else addRow(table, v); setEdit(null) }} />
      </Modal>}
    </section>
  )
}

export function ClassPicker({ cls, sec, onChange, all }) {
  return (
    <>
      <select aria-label="শ্রেণি" value={cls} onChange={(e) => onChange(e.target.value, sec)}>
        {all && <option value="">সব শ্রেণি</option>}{CLASSES.map((c) => <option key={c} value={c}>{c}</option>)}
      </select>
      <select aria-label="শাখা" value={sec} onChange={(e) => onChange(cls, e.target.value)}>
        {all && <option value="">সব শাখা</option>}{SECTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
      </select>
    </>
  )
}
