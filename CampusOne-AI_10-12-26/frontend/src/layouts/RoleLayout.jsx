import { useState, useEffect } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import api from '../services/api.js'

/**
 * Shared dashboard shell for STUDENT and STAFF roles.
 * props: title, sections = [{label, items:[{to,label,icon}]}], homePath
 */
export default function RoleLayout({ title, sections, homePath = '/' }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [departments, setDepartments] = useState([])
  const [deptId, setDeptId] = useState(() => localStorage.getItem('staffDeptId') || '')

  // Staff department selector — only departments the backend says this
  // staff member can access (home + HOD-granted).
  useEffect(() => {
    if (user?.role !== 'STAFF') return
    api.get('/staff/departments')
      .then((r) => {
        setDepartments(r.data || [])
        const saved = localStorage.getItem('staffDeptId')
        const valid = (r.data || []).some((d) => String(d.id) === saved)
        if (!valid && r.data?.length) {
          const home = r.data.find((d) => d.home) || r.data[0]
          localStorage.setItem('staffDeptId', String(home.id))
          setDeptId(String(home.id))
        }
      })
      .catch(() => {})
  }, [user?.role]) // eslint-disable-line

  const changeDept = (id) => {
    localStorage.setItem('staffDeptId', id)
    setDeptId(id)
    window.location.reload() // all staff pages refetch scoped to the new department
  }

  const handleLogout = async () => {
    await logout()
    navigate('/')
  }

  const roleColor = user?.role === 'STAFF' ? 'bg-blue-600' : user?.role === 'HOD' ? 'bg-violet-600' : 'bg-emerald-600'

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar */}
      <aside className="w-64 bg-navy-950 text-white flex flex-col fixed inset-y-0 z-30">
        <div className="px-5 py-5 border-b border-white/10">
          <div className="font-bold text-lg">CampusOne AI</div>
          <div className="text-xs text-navy-300">{title}</div>
        </div>
        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-5">
          {sections.map((s) => (
            <div key={s.label}>
              <div className="px-3 mb-1 text-[10px] font-semibold tracking-widest text-navy-400 uppercase">
                {s.label}
              </div>
              {s.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2 rounded-lg text-sm mb-0.5 transition-colors ${
                      isActive
                        ? 'bg-navy-700 text-white font-medium'
                        : 'text-navy-100 hover:bg-white/5 hover:text-white'
                    }`
                  }
                >
                  <span className="w-5 text-center">{item.icon}</span>
                  {item.label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="p-4 border-t border-white/10">
          <NavLink to={homePath} className="text-xs text-navy-300 hover:text-white">
            &larr; Back to portal
          </NavLink>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 ml-64 flex flex-col min-h-screen">
        {/* Topbar */}
        <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
          <div className="px-6 h-16 flex items-center justify-between">
            <div className="font-semibold text-navy-950">{title}</div>
            <div className="flex items-center gap-3">
              {user?.role === 'STAFF' && departments.length > 0 && (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500 font-medium">Department:</span>
                  <select
                    value={deptId}
                    onChange={(e) => changeDept(e.target.value)}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm bg-white"
                  >
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.code}{d.home ? ' (Home)' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              {/* notifications */}
              <div className="relative">
                <button
                  onClick={() => setNotifOpen(!notifOpen)}
                  className="relative p-2 rounded-lg hover:bg-slate-100 text-slate-500"
                  aria-label="Notifications"
                >
                  🔔
                  <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
                </button>
                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-72 bg-white rounded-xl shadow-xl border border-slate-200 p-4">
                    <div className="text-sm font-semibold text-slate-800 mb-2">Notifications</div>
                    <p className="text-xs text-slate-500">No new notifications.</p>
                  </div>
                )}
              </div>
              {/* profile menu */}
              <div className="relative">
                <button
                  onClick={() => setMenuOpen(!menuOpen)}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-slate-100"
                >
                  <span className={`w-8 h-8 rounded-full ${roleColor} text-white flex items-center justify-center text-sm font-bold`}>
                    {user?.name?.charAt(0)?.toUpperCase()}
                  </span>
                  <span className="hidden sm:block text-sm font-medium text-slate-700 text-left">
                    <span className="block leading-tight">{user?.name}</span>
                    <span className="block text-[10px] text-slate-400 leading-tight">{user?.role}</span>
                  </span>
                </button>
                {menuOpen && (
                  <div className="absolute right-0 mt-2 w-52 bg-white rounded-xl shadow-xl border border-slate-200 py-2">
                    <div className="px-4 py-2 border-b border-slate-100">
                      <div className="text-sm font-medium text-slate-800">{user?.name}</div>
                      <div className="text-xs text-slate-400">{user?.email}</div>
                    </div>
                    <button
                      onClick={() => { setMenuOpen(false); navigate('/change-password') }}
                      className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                    >
                      Change Password
                    </button>
                    <button
                      onClick={handleLogout}
                      className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                    >
                      Sign out
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
