import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../services/api.js'
import DashboardCard from '../../components/DashboardCard.jsx'

export default function StudentDashboard() {
  const [d, setD] = useState(null)
  const [err, setErr] = useState('')

  useEffect(() => {
    api.get('/student/overview').then((r) => setD(r.data))
      .catch((e) => setErr(e.response?.data?.message || 'Failed to load'))
  }, [])

  if (err) return <div className="text-red-600">{err}</div>
  if (!d) return <div className="text-slate-500">Loading…</div>

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-navy-950">Welcome, {d.name}</h1>
        <p className="text-sm text-slate-500">
          {d.departmentName} · Admission Year {d.admissionYear} · Semester {d.currentSemester ?? '—'}
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <DashboardCard title="Attendance" value={d.attendancePercentage != null ? d.attendancePercentage + '%' : '—'} icon="📅" />
        <DashboardCard title="Internal Avg" value={d.internalAverage != null ? d.internalAverage + '%' : '—'} icon="📝" />
        <DashboardCard title="Active Arrears" value={d.arrearCount} icon="⚠️" />
        <DashboardCard title="Semester" value={d.currentSemester ?? '—'} icon="🎓" />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <Panel title="Recent Announcements">
          {d.recentAnnouncements?.length ? d.recentAnnouncements.map((a) => (
            <Item key={a.id} title={a.title} sub={`${a.departmentName} · ${a.priority}`} />
          )) : <Empty text="No announcements" />}
        </Panel>
        <Panel title="Upcoming Events">
          {d.upcomingEvents?.length ? d.upcomingEvents.map((e) => (
            <Item key={e.id} title={e.title}
              sub={`${e.eventDate ? new Date(e.eventDate).toLocaleDateString() : ''} ${e.venue ? '· ' + e.venue : ''}`} />
          )) : <Empty text="No upcoming events" />}
        </Panel>
        <Panel title="Study Materials">
          {d.recentMaterials?.length ? d.recentMaterials.map((m) => (
            <Item key={m.id} title={m.title} sub={`${m.subjectCode || 'General'} · ${m.uploadedByName}`} />
          )) : <Empty text="No materials yet" />}
        </Panel>
      </div>
    </div>
  )
}

function Panel({ title, children }) {
  return (
    <div className="bg-white rounded-xl border border-blue-100 shadow-sm p-5">
      <h3 className="font-semibold text-navy-950 mb-3">{title}</h3>
      <div className="space-y-2">{children}</div>
    </div>
  )
}
function Item({ title, sub }) {
  return (
    <div className="border-b border-slate-50 pb-2 last:border-0">
      <div className="text-sm font-medium text-slate-800">{title}</div>
      <div className="text-xs text-slate-400">{sub}</div>
    </div>
  )
}
function Empty({ text }) {
  return <p className="text-sm text-slate-400">{text}</p>
}
