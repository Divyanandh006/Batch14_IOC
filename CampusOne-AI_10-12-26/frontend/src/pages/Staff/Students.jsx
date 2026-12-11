import { useEffect, useState } from 'react'
import api from '../../services/api.js'
import { useToast } from '../../components/Toast.jsx'

export default function Students() {
  const [data, setData] = useState({ content: [], totalPages: 0, totalElements: 0 })
  const [search, setSearch] = useState('')
  const [semester, setSemester] = useState('')
  const [page, setPage] = useState(0)
  const [selected, setSelected] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [subjects, setSubjects] = useState([])
  const toast = useToast()

  const load = () => {
    setLoading(true)
    const params = { page, size: 15 }
    if (search) params.search = search
    if (semester) params.semester = Number(semester)
    api.get('/staff/students', { params }).then((r) => setData(r.data))
      .catch(() => toast.error('Failed to load students'))
      .finally(() => setLoading(false))
  }
  useEffect(load, [page, search, semester])
  useEffect(() => { api.get('/staff/subjects').then((r) => setSubjects(r.data)).catch(() => {}) }, [])

  const openProfile = async (id) => {
    try {
      const { data } = await api.get(`/staff/students/${id}`)
      setProfile(data); setSelected(id)
    } catch (e) { toast.error(e.response?.data?.message || 'Failed') }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy-950">Students</h1>
          <p className="text-sm text-slate-500">{data.totalElements} students in your scope</p>
        </div>
        <div className="flex gap-2">
          <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(0) }}
            placeholder="Search name or email…"
            className="px-3 py-2 rounded-lg border border-slate-300 text-sm w-56" />
          <input type="number" value={semester} onChange={(e) => { setSemester(e.target.value); setPage(0) }}
            placeholder="Semester" min="1" max="12"
            className="px-3 py-2 rounded-lg border border-slate-300 text-sm w-28" />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-blue-100 shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs text-slate-500 uppercase">
            <tr>
              <th className="px-4 py-3">Name</th><th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Dept</th><th className="px-4 py-3">Year</th>
              <th className="px-4 py-3">Sem</th><th className="px-4 py-3">Attendance</th>
              <th className="px-4 py-3">Avg Marks</th><th className="px-4 py-3">Arrears</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan="9" className="px-4 py-8 text-center text-slate-400">Loading…</td></tr>
            ) : data.content.length === 0 ? (
              <tr><td colSpan="9" className="px-4 py-8 text-center text-slate-400">No students found</td></tr>
            ) : data.content.map((u) => (
              <tr key={u.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-medium text-slate-800">{u.name}</td>
                <td className="px-4 py-3 font-mono text-xs text-slate-600">{u.email}</td>
                <td className="px-4 py-3 text-slate-600">{u.departmentName}</td>
                <td className="px-4 py-3 text-slate-600">{u.admissionYear ?? '—'}</td>
                <td className="px-4 py-3 text-slate-600">{u.semester ?? '—'}</td>
                <td className="px-4 py-3">{u.attendancePercentage != null ? `${u.attendancePercentage}%` : '—'}</td>
                <td className="px-4 py-3">{u.averageMarks != null ? `${u.averageMarks}%` : '—'}</td>
                <td className="px-4 py-3">
                  {u.arrearCount > 0 ? <span className="text-red-600 font-medium">{u.arrearCount}</span> : '0'}
                </td>
                <td className="px-4 py-3">
                  <button onClick={() => openProfile(u.id)} className="text-navy-600 hover:underline text-xs font-medium">View</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {data.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button disabled={page === 0} onClick={() => setPage(page - 1)} className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm disabled:opacity-40">Prev</button>
          <span className="text-sm text-slate-500">Page {page + 1} of {data.totalPages}</span>
          <button disabled={page >= data.totalPages - 1} onClick={() => setPage(page + 1)} className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm disabled:opacity-40">Next</button>
        </div>
      )}

      {/* Student profile modal */}
      {selected && profile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/50 p-4" onClick={() => { setSelected(null); setProfile(null) }}>
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[85vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="px-6 py-4 border-b border-slate-200 flex justify-between items-center">
              <h3 className="text-lg font-semibold">{profile.name} — Academic Profile</h3>
              <button onClick={() => { setSelected(null); setProfile(null) }} className="text-slate-400 hover:text-slate-600 text-xl">&times;</button>
            </div>
            <div className="px-6 py-4 space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <Info label="Email" value={profile.email} />
                <Info label="Department" value={profile.departmentName} />
                <Info label="Admission Year" value={profile.admissionYear} />
                <Info label="Semester" value={profile.currentSemester} />
                <Info label="Phone" value={profile.phone} />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <Info label="Primary Domain" value={profile.primaryDomain} />
                <Info label="Secondary" value={profile.secondaryDomain} />
                <Info label="Third" value={profile.thirdDomain} />
              </div>
              <div>
                <div className="text-xs font-medium text-slate-500 mb-1">Skills</div>
                <div className="flex flex-wrap gap-1">
                  {profile.skills?.length ? profile.skills.map((s) => (
                    <span key={s} className="bg-navy-50 text-navy-800 text-xs px-2 py-0.5 rounded-full">{s}</span>
                  )) : <span className="text-slate-400">None</span>}
                </div>
              </div>
              <div>
                <div className="text-xs font-medium text-slate-500 mb-1">Coding Profiles</div>
                <div className="text-slate-600">
                  LeetCode: {profile.coding?.leetcodeUsername
                    ? `${profile.coding.leetcodeUsername} (${profile.coding.leetcodeVerified ? 'verified' : 'self-reported'})`
                    : '—'}
                  {' · '}SkillRack: {profile.coding?.skillrackUsername || '—'}
                </div>
              </div>
              <div>
                <div className="text-xs font-medium text-slate-500 mb-1">Resume</div>
                <div className="text-slate-600">{profile.resumeAvailable ? `Uploaded (${profile.resumeFileName})` : 'Not uploaded'}</div>
              </div>
              <div>
                <div className="text-xs font-medium text-slate-500 mb-1">Hackathons</div>
                {profile.hackathons?.length ? profile.hackathons.map((h) => (
                  <div key={h.id} className="text-slate-600">{h.name} ({h.year}) — {h.achievementType}</div>
                )) : <span className="text-slate-400">None</span>}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function Info({ label, value }) {
  return (
    <div>
      <div className="text-xs text-slate-400">{label}</div>
      <div className="font-medium text-slate-800">{value ?? '—'}</div>
    </div>
  )
}
