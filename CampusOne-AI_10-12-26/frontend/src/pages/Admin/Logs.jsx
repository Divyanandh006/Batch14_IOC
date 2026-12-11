import { useEffect, useState } from 'react'
import api from '../../services/api.js'

export default function Logs() {
  const [data, setData] = useState({ content: [], totalPages: 0 })
  const [page, setPage] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    api.get('/admin/logs', { params: { page, size: 20 } })
      .then((r) => setData(r.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [page])

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-navy-950">Security & Activity Logs</h1>
        <p className="text-sm text-slate-500">Administrative actions and security events</p>
      </div>

      <div className="bg-white rounded-xl border border-blue-100 shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs text-slate-500 uppercase">
            <tr><th className="px-4 py-3">Date</th><th className="px-4 py-3">Admin</th><th className="px-4 py-3">Action</th><th className="px-4 py-3">Details</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan="4" className="px-4 py-8 text-center text-slate-400">Loading…</td></tr>
            ) : data.content.length === 0 ? (
              <tr><td colSpan="4" className="px-4 py-8 text-center text-slate-400">No logs yet</td></tr>
            ) : data.content.map((l) => (
              <tr key={l.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                  {l.createdAt ? new Date(l.createdAt).toLocaleString() : '—'}
                </td>
                <td className="px-4 py-3 font-mono text-xs text-slate-600">{l.adminEmail}</td>
                <td className="px-4 py-3">
                  <span className="text-xs px-2 py-0.5 rounded-full bg-navy-50 text-navy-700 font-medium">{l.action}</span>
                </td>
                <td className="px-4 py-3 text-xs text-slate-500">{l.details || '—'}</td>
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
    </div>
  )
}
