// শুধু ডেমোর জন্য। আসল সিস্টেমে লগইন অবশ্যই সার্ভারে যাচাই করতে হবে।
import { useSyncExternalStore } from 'react'
import { getDB } from './store.js'

const KEY = 'school-demo-user'
let userId = sessionStorage.getItem(KEY)
const ls = new Set()
const set = (v) => { userId = v; v ? sessionStorage.setItem(KEY, v) : sessionStorage.removeItem(KEY); ls.forEach((f) => f()) }

export function login(username, password) {
  const u = getDB().users.find((x) => x.username === username.trim() && x.password === password)
  if (u) set(u.id)
  return u
}
export const loginAs = (u) => set(u.id)
export const logout = () => set(null)
export const useUser = () => {
  const id = useSyncExternalStore((f) => (ls.add(f), () => ls.delete(f)), () => userId)
  return getDB().users.find((u) => u.id === id) || null
}
export const ROLE_NAMES = { admin: 'অ্যাডমিন', accountant: 'অ্যাকাউন্ট্যান্ট', teacher: 'শিক্ষক', student: 'শিক্ষার্থী', parent: 'অভিভাবক' }
