import { useEffect, useMemo, useState } from 'react'
import api from '../../services/api.js'

export default function Attendance() {
  const [summary, setSummary] = useState([])
  const [records, setRecords] = useState([])
  const [filter, setFilter] = useState(null) // {semester, academicYear}
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/student/attendance/summary').then((r) => {
      setSummary(r.data)
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [])

  useEffect(() => {
    const params = {}
    if (filter?.semester != null) params.semester = filter.semester
    if (filter?.academicYear) params.academicYear = filter.academicYear
    api.get('/student/attendance', { params }).then((r) => setRecords(r.data)).catch(() => {})
  }, [filter])

  const pctColor = (p) => p >= 75 ? 'bg-emerald-500' : p >= 50 ? 'bg-amber-500' : 'bg-red-500'

  if (loading) return <div className="text-slate-500">Loading…</div>

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-950">My Attendance</h1>
        <p className="text-sm text-slate-500">Read-only view of your attendance records</p>
      </div>

      {summary.length === 0 ? (
        <div className="bg-white rounded-xl border border-blue-100 p-8 text-center text-slate-400">
          No attendance records published yet.
        </div>
      ) : (
        <>
          <div className="bg-white rounded-xl border border-blue-100 shadow-sm overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Semester</th><th className="px-4 py-3">Academic Year</th>
                  <th className="px-4 py-3">Working Days</th><th className="px-4 py-3">Present</th>
                  <th className="px-4 py-3">Absent</th><th className="px-4 py-3">Attendance %</th>
                  <th className="px-4 py-3 w-40"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {summary.map((s, i) => (
                  <tr key={i} className={filter && filter.semester === s.semester && filter.academicYear === s.academicYear ? 'bg-navy-50' : 'hover:bg-slate-50'}>
                    <td className="px-4 py-3 font-medium">Sem {s.semester ?? '—'}</td>
                    <td className="px-4 py-3">{s.academicYear || '—'}</td>
                    <td className="px-4 py-3">{s.totalDays}</td>
                    <td className="px-4 py-3 text-emerald-600">{s.presentDays}</td>
                    <td className="px-4 py-3 text-red-500">{s.absentDays}</td>
                    <td className="px-4 py-3 font-semibold">{s.percentage}%</td>
                    <td className="px-4 py-3">
                      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div className={`h-full ${pctColor(s.percentage)}`} style={{ width: `${s.percentage}%` }} />
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => setFilter(filter?.semester === s.semester && filter?.academicYear === s.academicYear ? null : { semester: s.semester, academicYear: s.academicYear })}
                        className="text-xs text-navy-600 hover:underline font-medium"
                      >
                        {filter && filter.semester === s.semester && filter.academicYear === s.academicYear ? 'Hide' : 'Details'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filter && (
            <div className="bg-white rounded-xl border border-blue-100 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 font-semibold text-navy-950">
                Detailed Records — Sem {filter.semester ?? '—'} {filter.academicYear || ''}
              </div>
              <div className="max-h-96 overflow-y-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-left text-xs text-slate-500 uppercase sticky top-0">
                    <tr><th className="px-4 py-2">Date</th><th className="px-4 py-2">Day</th><th className="px-4 py-2">Subject</th><th className="px-4 py-2">Period</th><th className="px-4 py-2">Status</th></tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {records.length === 0 ? (
                      <tr><td colSpan="5" className="px-4 py-6 text-center text-slate-400">No records</td></tr>
                    ) : records.map((r) => (
                      <tr key={r.id}>
                        <td className="px-4 py-2">{r.date}</td>
                        <td className="px-4 py-2">{r.day}</td>
                        <td className="px-4 py-2">{r.subjectCode} — {r.subjectName}</td>
                        <td className="px-4 py-2">{r.period}</td>
                        <td className="px-4 py-2">
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                            r.status === 'PRESENT' ? 'bg-emerald-100 text-emerald-700'
                            : r.status === 'LATE' ? 'bg-amber-100 text-amber-700'
                            : 'bg-red-100 text-red-700'}`}>{r.status}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
