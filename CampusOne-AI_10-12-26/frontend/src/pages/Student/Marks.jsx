import { useEffect, useState } from 'react'
import api from '../../services/api.js'

export default function Marks() {
  const [semesters, setSemesters] = useState([])
  const [semester, setSemester] = useState(null)
  const [marks, setMarks] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/student/marks').then((r) => {
      const sems = [...new Set(r.data.map((m) => m.semester).filter(Boolean))].sort()
      setSemesters(sems)
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [])

  useEffect(() => {
    const params = semester != null ? { semester } : {}
    api.get('/student/marks', { params }).then((r) => setMarks(r.data)).catch(() => {})
  }, [semester])

  if (loading) return <div className="text-slate-500">Loading…</div>

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy-950">My Marks</h1>
          <p className="text-sm text-slate-500">Read-only view of your assessment marks</p>
        </div>
        {semesters.length > 0 && (
          <select
            value={semester ?? ''}
            onChange={(e) => setSemester(e.target.value === '' ? null : Number(e.target.value))}
            className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
          >
            <option value="">All semesters</option>
            {semesters.map((s) => <option key={s} value={s}>Semester {s}</option>)}
          </select>
        )}
      </div>

      {marks.length === 0 ? (
        <div className="bg-white rounded-xl border border-blue-100 p-8 text-center text-slate-400">
          No marks published yet.
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {marks.map((m) => (
            <div key={m.subjectId} className="bg-white rounded-xl border border-blue-100 shadow-sm p-5">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <div className="font-semibold text-navy-950">{m.subjectCode} — {m.subjectName}</div>
                  <div className="text-xs text-slate-400">Semester {m.semester}</div>
                </div>
                <span className={`text-xs px-2 py-1 rounded-full font-semibold ${
                  m.status === 'PASS' ? 'bg-emerald-100 text-emerald-700'
                  : m.status === 'FAIL' || m.status === 'ARREAR' ? 'bg-red-100 text-red-700'
                  : 'bg-slate-100 text-slate-600'}`}>{m.status}</span>
              </div>

              {/* Internal assessments */}
              <div className="space-y-2 mb-4">
                <div className="text-xs font-medium text-slate-500 uppercase">Internal Assessments</div>
                {m.internals.length === 0 ? (
                  <p className="text-xs text-slate-400">Not published</p>
                ) : m.internals.map((i, idx) => (
                  <div key={idx} className="flex items-center gap-3 text-sm">
                    <span className="w-24 text-slate-500">{i.assessment}</span>
                    <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-navy-500" style={{ width: `${(i.marks / i.maxMarks) * 100}%` }} />
                    </div>
                    <span className="w-16 text-right font-medium">{i.marks}/{i.maxMarks}</span>
                  </div>
                ))}
                {m.internalPercentage != null && (
                  <div className="text-xs text-slate-500 pt-1">
                    Internal total: <span className="font-semibold text-navy-800">{m.internalTotal}/{m.internalMax} ({m.internalPercentage}%)</span>
                  </div>
                )}
              </div>

              {/* Semester exam */}
              <div>
                <div className="text-xs font-medium text-slate-500 uppercase mb-1">Semester Examination</div>
                {m.semesterExam ? (
                  <div className="flex items-center gap-3 text-sm">
                    <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-emerald-500" style={{ width: `${(m.semesterExam.marks / m.semesterExam.maxMarks) * 100}%` }} />
                    </div>
                    <span className="w-20 text-right font-medium">{m.semesterExam.marks}/{m.semesterExam.maxMarks}</span>
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">Not published</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
