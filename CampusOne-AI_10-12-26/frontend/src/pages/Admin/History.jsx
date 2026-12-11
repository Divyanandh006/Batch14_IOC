import { useEffect, useState } from 'react'
import api from '../../services/api.js'
import CredentialModal from '../../components/CredentialModal.jsx'

export default function History() {
  const [data, setData] = useState({ content: [], totalPages: 0 })
  const [page, setPage] = useState(0)
  const [loading, setLoading] = useState(true)
  const [credUserId, setCredUserId] = useState(null)

  useEffect(() => {
    setLoading(true)
    api.get('/admin/accounts/history', { params: { page, size: 20 } })
      .then((r) => setData(r.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [page])

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-navy-950">Account Creation History</h1>
        <p className="text-sm text-slate-500">Audit trail of all account creation attempts</p>
      </div>

      <div className="bg-white rounded-xl border border-blue-100 shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs text-slate-500 uppercase">
            <tr>
              <th className="px-4 py-3">Date</th><th className="px-4 py-3">Name</th><th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Role</th><th className="px-4 py-3">Source</th><th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">By</th><th className="px-4 py-3">Message</th><th className="px-4 py-3">Password</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan="9" className="px-4 py-8 text-center text-slate-400">Loading…</td></tr>
            ) : data.content.length === 0 ? (
              <tr><td colSpan="9" className="px-4 py-8 text-center text-slate-400">No history yet</td></tr>
            ) : data.content.map((h) => (
              <tr key={h.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                  {h.createdAt ? new Date(h.createdAt).toLocaleString() : '—'}
                </td>
                <td className="px-4 py-3 font-medium text-slate-800">{h.name}</td>
                <td className="px-4 py-3 font-mono text-xs text-slate-600">{h.email || '—'}</td>
                <td className="px-4 py-3 text-slate-600">{h.role}</td>
                <td className="px-4 py-3">
                  <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">{h.source}</span>
                </td>
                <td className="px-4 py-3">
                  <span className={`text-xs font-medium ${h.status === 'SUCCESS' ? 'text-emerald-600' : 'text-red-600'}`}>
                    {h.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-xs text-slate-500">{h.adminEmail}</td>
                <td className="px-4 py-3 text-xs text-slate-500 max-w-[200px] truncate" title={h.message}>{h.message}</td>
                <td className="px-4 py-3">
                  {h.status === 'SUCCESS' && h.userId ? (
                    <button onClick={() => setCredUserId(h.userId)} className="text-amber-700 hover:underline text-xs font-medium">View</button>
                  ) : <span className="text-xs text-slate-300">—</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {data.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button disabled={page === 0} onClick={() => setPage(page - 1)}
            className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm disabled:opacity-40">Prev</button>
          <span className="text-sm text-slate-500">Page {page + 1} of {data.totalPages}</span>
          <button disabled={page >= data.totalPages - 1} onClick={() => setPage(page + 1)}
            className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm disabled:opacity-40">Next</button>
        </div>
      )}

      <CredentialModal userId={credUserId} onClose={() => setCredUserId(null)} />
    </div>
  )
}
