import { useEffect, useState } from 'react'
import api from '../../services/api.js'
import DashboardCard from '../../components/DashboardCard.jsx'

export default function Dashboard() {
  const [stats, setStats] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/admin/dashboard')
      .then((r) => setStats(r.data))
      .catch((e) => setError(e.response?.data?.message || 'Failed to load dashboard'))
  }, [])

  if (error) return <div className="text-red-600">{error}</div>
  if (!stats) return <div className="text-slate-500">Loading dashboard…</div>

  const maxDept = Math.max(1, ...(stats.departmentStats || []).map((d) => d.userCount))

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-navy-950">Dashboard</h1>
        <p className="text-sm text-slate-500">Overview of campus accounts and activity</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <DashboardCard title="Total Students" value={stats.totalStudents} icon="🎓" />
        <DashboardCard title="Total Staff" value={stats.totalStaff} icon="🧑‍🏫" />
        <DashboardCard title="Total Departments" value={stats.totalDepartments} icon="🏛️" />
        <DashboardCard title="Active Accounts" value={stats.activeAccounts} icon="✅" subtitle={`${stats.totalAccounts} total`} />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <DashboardCard title="Accounts Created Today" value={stats.accountsCreatedToday} icon="🆕" />
        <DashboardCard title="Successful Creations" value={stats.successfulCreations} icon="✔️" />
        <DashboardCard title="Failed Creations" value={stats.failedCreations} icon="⚠️" />
        <DashboardCard title="Total Accounts" value={stats.totalAccounts} icon="👤" />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Department-wise stats */}
        <div className="bg-white rounded-xl border border-blue-100 shadow-sm p-6 lg:col-span-2">
          <h2 className="font-semibold text-navy-950 mb-4">Department-wise Statistics</h2>
          {stats.departmentStats?.length ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {stats.departmentStats.map((d) => (
                <div key={d.departmentId} className="border border-slate-100 rounded-lg p-4">
                  <div className="flex justify-between text-sm mb-2">
                    <span className="font-medium text-slate-700">{d.name} <span className="text-slate-400">({d.code})</span></span>
                    <span className="text-slate-500 font-semibold">{d.userCount}</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-navy-500 rounded-full"
                      style={{ width: `${(d.userCount / maxDept) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-400">No data yet</p>
          )}
        </div>
      </div>
    </div>
  )
}
