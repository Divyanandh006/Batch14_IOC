import { NavLink, Outlet } from 'react-router-dom'

const sections = [
  {
    label: 'MAIN',
    items: [{ to: 'dashboard', label: 'Dashboard', icon: '📊' }],
  },
  {
    label: 'USER MANAGEMENT',
    items: [
      { to: 'users', label: 'All Users', icon: '👥' },
      { to: 'students', label: 'Students', icon: '🎓' },
      { to: 'staff', label: 'Staff', icon: '🧑‍🏫' },
      { to: 'departments', label: 'Departments', icon: '🏛️' },
    ],
  },
  {
    label: 'AI MANAGEMENT',
    items: [
      { to: 'account-creation', label: 'Account Creation', icon: '✨' },
      { to: 'college-report', label: 'College Performance Report', icon: '📈' },
      { to: 'assistant', label: 'AI Assistant', icon: '🤖' },
      { to: 'history', label: 'Account Creation History', icon: '🕘' },
    ],
  },
  {
    label: 'SYSTEM',
    items: [
      { to: 'logs', label: 'Security & Activity Logs', icon: '🛡️' },
      { to: 'settings', label: 'Settings', icon: '⚙️' },
    ],
  },
]

export default function AdminLayout() {
  return (
    <div className="min-h-screen bg-slate-50 flex">
      <aside className="w-64 bg-navy-950 text-white flex flex-col fixed inset-y-0 z-30">
        <div className="px-5 py-5 border-b border-white/10">
          <div className="font-bold text-lg">CampusOne AI</div>
          <div className="text-xs text-navy-300">Admin Console</div>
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
      </aside>
      <main className="flex-1 ml-64 p-6 lg:p-8">
        <Outlet />
      </main>
    </div>
  )
}
