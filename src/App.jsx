import { Routes, Route, Navigate } from 'react-router-dom'
import { useUser } from './lib/auth.js'
import { MENU } from './menu.js'
import Layout from './components/Layout.jsx'
import Site from './pages/site/Site.jsx'
import Login from './pages/site/Login.jsx'
import Portal from './pages/portal/Portal.jsx'
import Dashboard from './pages/admin/Dashboard.jsx'
import { Students, Admissions, Teachers, Staff } from './pages/admin/People.jsx'
import Programs from './pages/admin/Programs.jsx'
import Attendance from './pages/admin/Attendance.jsx'
import Results from './pages/admin/Results.jsx'
import { Fees, Accounts, Payroll } from './pages/admin/Finance.jsx'
import { Routine, Academic, Inventory, Transport } from './pages/admin/Academic.jsx'
import { Messaging, Reports, Website, Users, Settings } from './pages/admin/System.jsx'

const PAGES = { '': Dashboard, students: Students, admissions: Admissions, programs: Programs, attendance: Attendance, results: Results, fees: Fees, accounts: Accounts, payroll: Payroll, teachers: Teachers, staff: Staff, routine: Routine, academic: Academic, inventory: Inventory, transport: Transport, messaging: Messaging, reports: Reports, website: Website, users: Users, settings: Settings }

function Guard({ roles, children }) {
  const user = useUser()
  if (!user) return <Navigate to="/login" replace />
  if (!roles.includes(user.role)) return <Navigate to={['student', 'parent'].includes(user.role) ? '/portal' : '/app'} replace />
  return children
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/portal/:page?" element={<Guard roles={['student', 'parent']}><Portal /></Guard>} />
      <Route path="/app" element={<Guard roles={['admin', 'accountant', 'teacher']}><Layout /></Guard>}>
        {MENU.map(({ path, roles }) => { const Page = PAGES[path]; return <Route key={path} path={path} element={<Guard roles={roles}><Page /></Guard>} /> })}
        <Route path="*" element={<Navigate to="/app" replace />} />
      </Route>
      <Route path="/*" element={<Site />} />
    </Routes>
  )
}
