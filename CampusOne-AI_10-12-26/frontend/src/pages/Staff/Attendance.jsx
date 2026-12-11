import { useEffect, useMemo, useState } from 'react'
import api from '../../services/api.js'
import { useToast } from '../../components/Toast.jsx'

const STATUSES = ['PRESENT', 'ABSENT', 'ON_DUTY', 'LEAVE']
const STATUS_STYLE = {
  PRESENT: 'bg-emerald-600', ABSENT: 'bg-red-500', ON_DUTY: 'bg-blue-600', LEAVE: 'bg-amber-500',
}
const STATUS_BADGE = {
  PRESENT: 'bg-emerald-100 text-emerald-700', ABSENT: 'bg-red-100 text-red-700',
  ON_DUTY: 'bg-blue-100 text-blue-700', LEAVE: 'bg-amber-100 text-amber-800', LATE: 'bg-amber-100 text-amber-700',
}

export default function StaffAttendance() {
  const [rosterAll, setRosterAll] = useState([])
  const [admissionYear, setAdmissionYear] = useState('')
  const [semester, setSemester] = useState('')
  const [subjectId, setSubjectId] = useState('')
  const [subjects, setSubjects] = useState([])
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))
  const [period, setPeriod] = useState('P1')
  const [academicYear, setAcademicYear] = useState('2025-2026')
  const [roster, setRoster] = useState([])
  const [marks, setMarks] = useState({})
  const [saving, setSaving] = useState(false)
  const [history, setHistory] = useState([])
  const [histLoading, setHistLoading] = useState(false)
  const toast = useToast()

  // Load assigned subjects + full roster once for filter options
  useEffect(() => {
    api.get('/staff/subjects').then((r) => setSubjects(r.data)).catch(() => {})
    api.get('/staff/class/roster').then((r) => setRosterAll(r.data)).catch(() => {})
  }, [])

  const yearOptions = useMemo(() =>
    [...new Set(rosterAll.map((s) => s.admissionYear).filter(Boolean))].sort((a, b) => b - a),
    [rosterAll])
  const semOptions = useMemo(() =>
    [...new Set(rosterAll.map((s) => s.semester).filter(Boolean))].sort((a, b) => a - b),
    [rosterAll])

  // Load class roster when year/semester change
  useEffect(() => {
    const params = {}
    if (admissionYear) params.admissionYear = admissionYear
    if (semester) params.semester = semester
    api.get('/staff/class/roster', { params })
      .then((r) => setRoster(r.data))
      .catch((e) => toast.error(e.response?.data?.message || 'Cannot load roster'))
  }, [admissionYear, semester]) // eslint-disable-line

  // Prefill existing attendance for selected date/period/subject (edit support)
  useEffect(() => {
    if (!date || !period) return
    const params = { from: date, to: date }
    if (subjectId) params.subjectId = subjectId
    if (admissionYear) params.admissionYear = admissionYear
    if (semester) params.semester = semester
    api.get('/staff/attendance/history', { params })
      .then((r) => {
        const init = {}
        roster.forEach((s) => { init[s.studentId] = 'PRESENT' })
        r.data.forEach((rec) => {
          if (rec.period === period && roster.some((s) => s.studentId === rec.studentId)) {
            init[rec.studentId] = rec.status
          }
        })
        setMarks(init)
      }).catch(() => {})
  }, [date, period, subjectId, admissionYear, semester, roster]) // eslint-disable-line

  const loadHistory = async () => {
    setHistLoading(true)
    try {
      const params = {}
      if (admissionYear) params.admissionYear = admissionYear
      if (semester) params.semester = semester
      if (subjectId) params.subjectId = subjectId
      const { data } = await api.get('/staff/attendance/history', { params })
      setHistory(data)
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to load history')
    } finally { setHistLoading(false) }
  }
  useEffect(() => { loadHistory() }, [admissionYear, semester, subjectId]) // eslint-disable-line

  const save = async () => {
    if (!roster.length) { toast.error('No students in selected class'); return }
    setSaving(true)
    try {
      await api.post('/staff/attendance/batch', {
        subjectId: subjectId ? Number(subjectId) : null,
        date, period,
        semester: semester ? Number(semester) : null,
        academicYear,
        records: Object.fromEntries(Object.entries(marks).map(([k, v]) => [Number(k), v])),
      })
      toast.success('Attendance saved')
      loadHistory()
    } catch (e) {
      toast.error(e.response?.data?.message || 'Save failed')
    } finally { setSaving(false) }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-950">Attendance Management</h1>
        <p className="text-sm text-slate-500">Select class, date and period — then mark each student</p>
      </div>

      <div className="bg-white rounded-xl border border-blue-100 shadow-sm p-5">
        <div className="grid sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Admission Year</label>
            <select value={admissionYear} onChange={(e) => setAdmissionYear(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white">
              <option value="">All years</option>
              {yearOptions.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Semester</label>
            <select value={semester} onChange={(e) => setSemester(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white">
              <option value="">All semesters</option>
              {semOptions.map((s) => <option key={s} value={s}>Sem {s}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Subject (optional)</label>
            <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white">
              <option value="">Class attendance</option>
              {subjects.map((s) => <option key={s.id} value={s.id}>{s.code}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Date</label>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Period</label>
            <select value={period} onChange={(e) => setPeriod(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm">
              {[1,2,3,4,5,6,7,8].map((i) => <option key={i} value={`P${i}`}>P{i}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Academic Year</label>
            <input value={academicYear} onChange={(e) => setAcademicYear(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" placeholder="2025-2026" />
          </div>
        </div>
      </div>

      {roster.length > 0 && (
        <div className="bg-white rounded-xl border border-blue-100 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <span className="font-semibold text-navy-950">Class Roster — {roster.length} students</span>
            <button onClick={save} disabled={saving}
              className="px-5 py-2 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50">
              {saving ? 'Saving…' : 'Save Attendance'}
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs text-slate-500 uppercase">
                <tr><th className="px-4 py-3">#</th><th className="px-4 py-3">Student</th><th className="px-4 py-3">Email</th><th className="px-4 py-3">Year</th><th className="px-4 py-3">Status</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {roster.map((s, i) => (
                  <tr key={s.studentId}>
                    <td className="px-4 py-2 text-slate-400">{i + 1}</td>
                    <td className="px-4 py-2 font-medium text-slate-800">{s.name}</td>
                    <td className="px-4 py-2 font-mono text-xs text-slate-600">{s.email}</td>
                    <td className="px-4 py-2 text-slate-600">{s.admissionYear || '—'}</td>
                    <td className="px-4 py-2">
                      <div className="flex gap-1 flex-wrap">
                        {STATUSES.map((st) => (
                          <button key={st}
                            onClick={() => setMarks({ ...marks, [s.studentId]: st })}
                            className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                              marks[s.studentId] === st
                                ? `${STATUS_STYLE[st]} text-white`
                                : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}>
                            {st.replace('_', ' ')}
                          </button>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Attendance history */}
      <div className="bg-white rounded-xl border border-blue-100 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="font-semibold text-navy-950">Attendance History</h2>
          <p className="text-xs text-slate-500">Previously saved records for the selected class</p>
        </div>
        <div className="max-h-96 overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs text-slate-500 uppercase sticky top-0">
              <tr><th className="px-4 py-2">Date</th><th className="px-4 py-2">Student</th><th className="px-4 py-2">Subject</th><th className="px-4 py-2">Period</th><th className="px-4 py-2">Status</th><th className="px-4 py-2">Marked By</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {histLoading ? (
                <tr><td colSpan="6" className="px-4 py-6 text-center text-slate-400">Loading…</td></tr>
              ) : history.length === 0 ? (
                <tr><td colSpan="6" className="px-4 py-6 text-center text-slate-400">No records found</td></tr>
              ) : history.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-2">{r.date}</td>
                  <td className="px-4 py-2 font-medium text-slate-800">{r.studentName}</td>
                  <td className="px-4 py-2 text-slate-600">{r.subjectCode || 'Class'}</td>
                  <td className="px-4 py-2">{r.period}</td>
                  <td className="px-4 py-2">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_BADGE[r.status] || 'bg-slate-100 text-slate-600'}`}>{r.status.replace('_', ' ')}</span>
                  </td>
                  <td className="px-4 py-2 text-xs text-slate-500">{r.markedBy || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
