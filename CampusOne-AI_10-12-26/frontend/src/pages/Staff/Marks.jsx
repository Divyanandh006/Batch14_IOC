import { useEffect, useMemo, useState } from 'react'
import api from '../../services/api.js'
import { useToast } from '../../components/Toast.jsx'

export default function StaffMarks() {
  const [subjects, setSubjects] = useState([])
  const [subjectId, setSubjectId] = useState('')
  const [subjectQuery, setSubjectQuery] = useState('')
  const [showSug, setShowSug] = useState(false)
  const [admissionYear, setAdmissionYear] = useState('')
  const [semester, setSemester] = useState('')
  const [rosterAll, setRosterAll] = useState([])
  const [type, setType] = useState('INTERNAL')
  const [assessment, setAssessment] = useState('Internal 1')
  const [grid, setGrid] = useState([])
  const [entries, setEntries] = useState({})
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(false)
  const toast = useToast()

  useEffect(() => {
    api.get('/staff/subjects').then((r) => {
      setSubjects(r.data)
      if (r.data.length) {
        setSubjectId(String(r.data[0].id))
        setSemester(String(r.data[0].semester))
        setSubjectQuery(`${r.data[0].code} — ${r.data[0].name}`)
      }
    }).catch(() => {})
    api.get('/staff/class/roster').then((r) => setRosterAll(r.data)).catch(() => {})
  }, [])

  const yearOptions = useMemo(() =>
    [...new Set(rosterAll.map((s) => s.admissionYear).filter(Boolean))].sort((a, b) => b - a),
    [rosterAll])
  const semOptions = useMemo(() =>
    [...new Set(rosterAll.map((s) => s.semester).filter(Boolean))].sort((a, b) => a - b),
    [rosterAll])

  const subjectSuggestions = useMemo(() => {
    const q = subjectQuery.trim().toLowerCase()
    return subjects
      .filter((s) => !semester || String(s.semester) === String(semester))
      .filter((s) => !q || `${s.code} ${s.name}`.toLowerCase().includes(q))
      .slice(0, 8)
  }, [subjects, subjectQuery, semester])

  const pickSubject = (s) => {
    setSubjectId(String(s.id))
    setSubjectQuery(`${s.code} — ${s.name}`)
    setShowSug(false)
    if (s.semester && !semester) setSemester(String(s.semester))
  }

  const loadGrid = () => {
    if (!subjectId || !semester) { setGrid([]); return }
    setLoading(true)
    api.get('/staff/marks/grid', {
      params: { subjectId, semester, ...(admissionYear ? { admissionYear } : {}) },
    })
      .then((r) => {
        setGrid(r.data)
        const init = {}
        r.data.forEach((row) => {
          const existing = type === 'SEMESTER' ? null : (row.internals?.find((i) => i.assessment === assessment) || row.internals?.[0])
          init[row.studentId] = {
            marks: existing?.marks ?? '',
            maxMarks: existing?.maxMarks ?? (type === 'SEMESTER' ? 100 : 50),
          }
        })
        setEntries(init)
      })
      .catch((e) => toast.error(e.response?.data?.message || 'Failed to load grid'))
      .finally(() => setLoading(false))
  }
  useEffect(loadGrid, [subjectId, semester, admissionYear, type, assessment]) // eslint-disable-line

  const save = async () => {
    setSaving(true)
    try {
      const payload = {
        subjectId: Number(subjectId), semester: Number(semester), type,
        assessment: type === 'INTERNAL' ? assessment : undefined,
        entries: grid.map((row) => {
          const e = entries[row.studentId] || {}
          return {
            studentId: row.studentId,
            marks: e.marks === '' || e.marks == null ? null : Number(e.marks),
            maxMarks: Number(e.maxMarks || 0),
          }
        }),
      }
      await api.post('/staff/marks', payload)
      toast.success('Marks saved')
      loadGrid()
    } catch (e) {
      toast.error(e.response?.data?.message || 'Save failed')
    } finally { setSaving(false) }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-950">Marks Management</h1>
        <p className="text-sm text-slate-500">Select class and subject — enter marks for every student</p>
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
              <option value="">Select…</option>
              {semOptions.map((s) => <option key={s} value={s}>Sem {s}</option>)}
              {!semOptions.length && <option value="1">Sem 1</option>}
            </select>
          </div>
          <div className="relative">
            <label className="block text-xs font-medium text-slate-500 mb-1">Subject</label>
            <input
              value={subjectQuery}
              onChange={(e) => { setSubjectQuery(e.target.value); setSubjectId(''); setShowSug(true) }}
              onFocus={() => setShowSug(true)}
              onBlur={() => setTimeout(() => setShowSug(false), 150)}
              placeholder="Type to search subject…"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
            {showSug && subjectSuggestions.length > 0 && (
              <ul className="absolute z-20 mt-1 w-full bg-white border border-slate-200 rounded-lg shadow-lg max-h-56 overflow-auto">
                {subjectSuggestions.map((s) => (
                  <li key={s.id}>
                    <button type="button" onMouseDown={() => pickSubject(s)}
                      className="w-full text-left px-3 py-2 text-sm hover:bg-blue-50">
                      <span className="font-mono text-xs text-slate-500">{s.code}</span> — {s.name}
                      <span className="text-xs text-slate-400"> (Sem {s.semester})</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {subjectId && <div className="text-xs text-emerald-600 mt-1">Selected subject loaded</div>}
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Type</label>
            <select value={type} onChange={(e) => setType(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm">
              <option value="INTERNAL">Internal Assessment</option>
              <option value="SEMESTER">Semester Exam</option>
            </select>
          </div>
          {type === 'INTERNAL' && (
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Assessment</label>
              <input value={assessment} onChange={(e) => setAssessment(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" placeholder="Internal 1" />
            </div>
          )}
        </div>
      </div>

      {loading ? (
        <div className="text-slate-500">Loading…</div>
      ) : grid.length === 0 ? (
        <div className="bg-white rounded-xl border border-blue-100 p-8 text-center text-slate-400">
          No students found for the selected class. Adjust year/semester filters.
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-blue-100 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <span className="font-semibold text-navy-950">{grid.length} students</span>
            <button onClick={save} disabled={saving}
              className="px-5 py-2 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50">
              {saving ? 'Saving…' : 'Save Marks'}
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs text-slate-500 uppercase">
                <tr><th className="px-4 py-3">Student</th><th className="px-4 py-3">Email</th><th className="px-4 py-3 w-32">Marks</th><th className="px-4 py-3 w-24">Max</th><th className="px-4 py-3">%</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {grid.map((row) => {
                  const e = entries[row.studentId] || {}
                  const over = e.marks !== '' && e.marks != null && Number(e.maxMarks) > 0 && Number(e.marks) > Number(e.maxMarks)
                  return (
                    <tr key={row.studentId} className={over ? 'bg-red-50/50' : ''}>
                      <td className="px-4 py-2 font-medium text-slate-800">{row.name}</td>
                      <td className="px-4 py-2 font-mono text-xs text-slate-600">{row.email}</td>
                      <td className="px-4 py-2">
                        <input type="number" step="0.5" min="0"
                          value={e.marks ?? ''}
                          onChange={(ev) => setEntries({ ...entries, [row.studentId]: { ...e, marks: ev.target.value } })}
                          className={`w-24 px-2 py-1.5 rounded border text-sm ${over ? 'border-red-400' : 'border-slate-300'}`} />
                      </td>
                      <td className="px-4 py-2">
                        <input type="number" min="1"
                          value={e.maxMarks ?? 50}
                          onChange={(ev) => setEntries({ ...entries, [row.studentId]: { ...e, maxMarks: ev.target.value } })}
                          className="w-20 px-2 py-1.5 rounded border border-slate-300 text-sm" />
                      </td>
                      <td className="px-4 py-2 text-slate-600">
                        {e.marks !== '' && e.marks != null && e.maxMarks
                          ? Math.round((Number(e.marks) / Number(e.maxMarks)) * 100) + '%'
                          : '—'}
                        {over && <div className="text-xs text-red-600">exceeds max</div>}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
