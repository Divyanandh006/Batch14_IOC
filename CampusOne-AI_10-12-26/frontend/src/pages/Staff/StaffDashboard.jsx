import { useEffect, useState } from 'react'
import api from '../../services/api.js'
import DashboardCard from '../../components/DashboardCard.jsx'

export default function StaffDashboard() {
  const [d, setD] = useState(null)
  const [err, setErr] = useState('')

  useEffect(() => {
    api.get('/staff/overview').then((r) => setD(r.data))
      .catch((e) => setErr(e.response?.data?.message || 'Failed to load'))
  }, [])

  if (err) return <div className="text-red-600">{err}</div>
  if (!d) return <div className="text-slate-500">Loading…</div>

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-navy-950">Welcome, {d.name}</h1>
        <p className="text-sm text-slate-500">
          {d.departmentName}{d.designation ? ` · ${d.designation}` : ''}
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <DashboardCard title="Students in Scope" value={d.totalStudentsInScope} icon="🎓" />
        <DashboardCard title="Assigned Subjects" value={d.assignedSubjects?.length ?? 0} icon="📚" />
        <DashboardCard title="Assigned Classes" value={d.assignedClasses?.length ?? 0} icon="🏫" />
        <DashboardCard title="Announcements" value={d.recentAnnouncements?.length ?? 0} icon="📢" />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-blue-100 shadow-sm p-6">
          <h2 className="font-semibold text-navy-950 mb-4">My Assigned Subjects</h2>
          {d.assignedSubjects?.length ? (
            <div className="flex flex-wrap gap-2">
              {d.assignedSubjects.map((s) => (
                <span key={s.id} className="bg-navy-50 text-navy-800 text-sm px-3 py-1.5 rounded-lg">
                  {s.code} — {s.name} <span className="text-navy-400">(Sem {s.semester})</span>
                </span>
              ))}
            </div>
          ) : <p className="text-sm text-slate-400">No subject assignments yet — contact admin.</p>}
          {d.assignedClasses?.length > 0 && (
            <div className="mt-4">
              <div className="text-xs font-medium text-slate-500 uppercase mb-2">Classes</div>
              <div className="flex flex-wrap gap-2">
                {d.assignedClasses.map((c, i) => (
                  <span key={i} className="bg-slate-100 text-slate-700 text-sm px-3 py-1.5 rounded-lg">{c}</span>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-blue-100 shadow-sm p-6">
          <h2 className="font-semibold text-navy-950 mb-4">Recent Announcements</h2>
          {d.recentAnnouncements?.length ? (
            <ul className="space-y-3">
              {d.recentAnnouncements.slice(0, 5).map((a) => (
                <li key={a.id} className="text-sm border-b border-slate-50 pb-2 last:border-0">
                  <div className="font-medium text-slate-800">{a.title}</div>
                  <div className="text-xs text-slate-400">{a.departmentName} · {a.priority}</div>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-slate-400">No announcements</p>}
        </div>
      </div>
    </div>
  )
}
