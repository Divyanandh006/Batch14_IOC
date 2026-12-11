import { useEffect, useState, useCallback } from 'react'
import api from '../../services/api.js'
import { useToast } from '../../components/Toast.jsx'

export default function StaffAccess() {
  const [deptStaff, setDeptStaff] = useState([])
  const [granted, setGranted] = useState([])
  const [candidates, setCandidates] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(false)
  const toast = useToast()

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [a, b, c] = await Promise.all([
        api.get('/hod/staff'),
        api.get('/hod/access-records'),
        api.get('/hod/staff/candidates', { params: { search: search || undefined } }),
      ])
      setDeptStaff(a.data)
      setGranted(b.data)
      setCandidates(c.data)
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to load')
    } finally { setLoading(false) }
  }, [search, toast])

  useEffect(() => { load() }, [load])

  const grant = async (staffId) => {
    try {
      await api.post(`/hod/staff/${staffId}/grant`, {})
      toast.success('Department access granted')
      load()
    } catch (e) { toast.error(e.response?.data?.message || 'Grant failed') }
  }

  const revoke = async (staffId) => {
    try {
      await api.post(`/hod/staff/${staffId}/revoke`, {})
      toast.success('Department access revoked')
      load()
    } catch (e) { toast.error(e.response?.data?.message || 'Revoke failed') }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-950">Staff Access Management</h1>
        <p className="text-sm text-slate-500">Grant or revoke your department's access for staff from other departments.</p>
      </div>

      {/* My department staff — home access is automatic */}
      <div className="bg-white rounded-xl border border-blue-100 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="font-semibold text-navy-950">My Department Staff</h2>
          <p className="text-xs text-slate-400">Home department — full access is automatic.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs text-slate-500 uppercase">
              <tr><th className="px-4 py-3">Name</th><th className="px-4 py-3">Email</th><th className="px-4 py-3">Department</th><th className="px-4 py-3">Access</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {deptStaff.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-3 font-medium">{s.name}</td>
                  <td className="px-4 py-3 font-mono text-xs">{s.email}</td>
                  <td className="px-4 py-3">{s.homeDepartment}</td>
                  <td className="px-4 py-3"><span className="text-xs bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full">Home — Full Access</span></td>
                </tr>
              ))}
              {!deptStaff.length && <tr><td colSpan={4} className="px-4 py-6 text-center text-slate-400">No staff in your department.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {/* Cross-department access */}
      <div className="bg-white rounded-xl border border-blue-100 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold text-navy-950">Cross-Department Access</h2>
            <p className="text-xs text-slate-400">Staff from other departments you have granted or can grant access to.</p>
          </div>
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name or email…"
            className="px-3 py-2 rounded-lg border border-slate-300 text-sm w-64" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs text-slate-500 uppercase">
              <tr><th className="px-4 py-3">Name</th><th className="px-4 py-3">Email</th><th className="px-4 py-3">Home Dept</th><th className="px-4 py-3">Access Status</th><th className="px-4 py-3">Granted</th><th className="px-4 py-3">Action</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {candidates.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium">{s.name}</td>
                  <td className="px-4 py-3 font-mono text-xs">{s.email}</td>
                  <td className="px-4 py-3">{s.homeDepartment || '—'}</td>
                  <td className="px-4 py-3">
                    {s.accessStatus === 'ACTIVE' && <span className="text-xs bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full">Access Granted</span>}
                    {s.accessStatus === 'REVOKED' && <span className="text-xs bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full">Revoked</span>}
                    {s.accessStatus === 'NONE' && <span className="text-xs bg-amber-50 text-amber-700 px-2 py-0.5 rounded-full">No Access</span>}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">{s.grantedAt ? new Date(s.grantedAt).toLocaleDateString() : '—'}</td>
                  <td className="px-4 py-3">
                    {s.accessStatus === 'ACTIVE' ? (
                      <button onClick={() => revoke(s.id)} className="text-xs px-3 py-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 font-medium">Revoke Access</button>
                    ) : (
                      <button onClick={() => grant(s.id)} className="text-xs px-3 py-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 font-medium">Enable Access</button>
                    )}
                  </td>
                </tr>
              ))}
              {!candidates.length && !loading && <tr><td colSpan={6} className="px-4 py-6 text-center text-slate-400">No staff found.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {/* Granted staff detail (incl. revoked history) */}
      {granted.length > 0 && (
        <div className="bg-white rounded-xl border border-blue-100 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100">
            <h2 className="font-semibold text-navy-950">Access Records</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs text-slate-500 uppercase">
                <tr><th className="px-4 py-3">Staff</th><th className="px-4 py-3">Home Dept</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Granted At</th><th className="px-4 py-3">Granted By</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {granted.map((g, i) => (
                  <tr key={i}>
                    <td className="px-4 py-3"><div className="font-medium">{g.name}</div><div className="text-xs text-slate-400 font-mono">{g.email}</div></td>
                    <td className="px-4 py-3">{g.homeDepartment}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full ${g.accessStatus === 'ACTIVE' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>{g.accessStatus}</span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">{g.grantedAt ? new Date(g.grantedAt).toLocaleString() : '—'}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">{g.grantedBy || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
