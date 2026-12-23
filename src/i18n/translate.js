/* এই ফাইল কিছু import করে না: Vite JSX runtime আগাম bundle করে রাখে,
   তাই অভিধান এখানে টানলে পুরনো কপি থেকে যায়। অনুবাদক বসায় ./index.js */
const PROPS = ['placeholder', 'aria-label', 'title', 'alt']

/* JSX-এর লেখা স্ক্রিনে যাওয়ার আগে অনুবাদ হয়; সেভ হওয়া ডাটা বদলায় না */
export function translate(type, props) {
  const tr = globalThis.__tr
  if (!tr || !props || props['data-raw']) return props
  const child = (c) => (Array.isArray(c) ? c.map(child) : tr(c))
  const out = { ...props }
  if ('children' in out) out.children = child(out.children)
  if (typeof type === 'string') for (const k of PROPS) if (k in out) out[k] = tr(out[k])
  return out
}
