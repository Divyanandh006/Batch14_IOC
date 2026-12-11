import { useEffect, useState } from 'react'
import api from '../../services/api.js'

export default function HodDashboard() {
  const [data, setData] = useState(null)

  useEffect(() => {
    api.get('/hod/overview').then((r) => setData(r.data)).catch(() => {})
  }, [])

  if (!data) return <p className="text-slate-500">Loading…</p>

  const cards = [
    ['Department', `${data.departmentCode} — ${data.departmentName}`],
    ['HOD', data.hodName],
    ['Department Students', data.totalStudents],
    ['Department Staff', data.totalStaff],
    ['Staff with Access', data.staffWithAccess],
    ['Cross-Dept Grants', data.crossDepartmentGrants],
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-950">HOD Dashboard</h1>
        <p className="text-sm text-slate-500">{data.departmentName} · {data.hodEmail}</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {cards.map(([label, value]) => (
          <div key={label} className="bg-white rounded-xl border border-blue-100 shadow-sm p-4">
            <div className="text-lg font-bold text-navy-950 truncate">{value ?? '—'}</div>
            <div className="text-xs text-slate-500 mt-1">{label}</div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-blue-100 shadow-sm p-6">
        <h2 className="font-semibold text-navy-950 mb-3">Department Announcements</h2>
        {data.announcements?.length ? (
          <ul className="divide-y divide-slate-100">
            {data.announcements.map((a) => (
              <li key={a.id} className="py-2 flex items-center justify-between">
                <span className="text-sm text-slate-700">{a.title}</span>
                <span className="text-xs text-slate-400">{a.publishedAt ? new Date(a.publishedAt).toLocaleDateString() : ''}</span>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-slate-400">No announcements.</p>}
      </div>
    </div>
  )
}
