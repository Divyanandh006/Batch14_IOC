import { useEffect, useState } from 'react'
import api from '../../services/api.js'
import { useToast } from '../../components/Toast.jsx'
import { downloadFile } from '../../utils/files.js'

const DOMAINS = ['Artificial Intelligence & Machine Learning', 'Cloud Computing', 'DevOps', 'Full Stack Development', 'Data Science', 'Data Analytics', 'Cybersecurity', 'Java Development', 'Python Development', 'Embedded Systems', 'Other']

export default function Placement() {
  const [filters, setFilters] = useState({ primaryDomain: '', secondaryDomain: '', skill: '', hasResume: '', hasLeetcode: '', hasHackathon: '' })
  const [data, setData] = useState({ content: [], totalElements: 0 })
  const [page, setPage] = useState(0)
  const [loading, setLoading] = useState(true)
  const toast = useToast()

  const load = () => {
    setLoading(true)
    const params = { page, size: 15 }
    Object.entries(filters).forEach(([k, v]) => { if (v !== '') params[k] = v === 'true' || v === 'false' ? v : v })
    api.get('/staff/placement/students', { params })
      .then((r) => setData(r.data))
      .catch((e) => toast.error(e.response?.data?.message || 'Failed'))
      .finally(() => setLoading(false))
  }
  useEffect(load, [page])

  const apply = () => { setPage(0); load() }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-950">Placement Intelligence</h1>
        <p className="text-sm text-slate-500">Filter students by domains, skills and career readiness</p>
      </div>

      <div className="bg-white rounded-xl border border-blue-100 shadow-sm p-5">
        <div className="grid sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <select value={filters.primaryDomain} onChange={(e) => setFilters({ ...filters, primaryDomain: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white">
            <option value="">Primary domain…</option>
            {DOMAINS.map((d) => <option key={d}>{d}</option>)}
          </select>
          <select value={filters.secondaryDomain} onChange={(e) => setFilters({ ...filters, secondaryDomain: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white">
            <option value="">Secondary domain…</option>
            {DOMAINS.map((d) => <option key={d}>{d}</option>)}
          </select>
          <input value={filters.skill} onChange={(e) => setFilters({ ...filters, skill: e.target.value })} placeholder="Skill contains…" className="px-3 py-2 rounded-lg border border-slate-300 text-sm" />
          <select value={filters.hasResume} onChange={(e) => setFilters({ ...filters, hasResume: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white">
            <option value="">Resume: any</option><option value="true">Has resume</option><option value="false">No resume</option>
          </select>
          <select value={filters.hasLeetcode} onChange={(e) => setFilters({ ...filters, hasLeetcode: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white">
            <option value="">LeetCode: any</option><option value="true">Has profile</option><option value="false">No profile</option>
          </select>
          <select value={filters.hasHackathon} onChange={(e) => setFilters({ ...filters, hasHackathon: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white">
            <option value="">Hackathon: any</option><option value="true">Participated</option><option value="false">None</option>
          </select>
        </div>
        <button onClick={apply} className="mt-4 px-5 py-2 rounded-lg bg-navy-600 text-white text-sm font-semibold hover:bg-navy-700">Apply Filters</button>
      </div>

      <div className="bg-white rounded-xl border border-blue-100 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 text-sm text-slate-500">{data.totalElements} matching students</div>
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs text-slate-500 uppercase">
            <tr><th className="px-4 py-3">Student</th><th className="px-4 py-3">Dept</th><th className="px-4 py-3">Sem</th><th className="px-4 py-3">Primary Domain</th><th className="px-4 py-3">Resume</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? <tr><td colSpan="5" className="px-4 py-8 text-center text-slate-400">Loading…</td></tr>
            : data.content.length === 0 ? <tr><td colSpan="5" className="px-4 py-8 text-center text-slate-400">No students match</td></tr>
            : data.content.map((s) => (
              <tr key={s.id} className="hover:bg-slate-50">
                <td className="px-4 py-3"><div className="font-medium text-slate-800">{s.name}</div><div className="text-xs font-mono text-slate-400">{s.email}</div></td>
                <td className="px-4 py-3 text-slate-600">{s.departmentName}</td>
                <td className="px-4 py-3 text-slate-600">{s.semester ?? '—'}</td>
                <td className="px-4 py-3 text-slate-600">{s.primaryDomain || '—'}</td>
                <td className="px-4 py-3">{s.resumeAvailable ? <span className="text-emerald-600 text-xs font-medium">✓ Uploaded</span> : <span className="text-slate-400 text-xs">—</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
