import { useEffect, useState } from 'react'
import api from '../../services/api.js'
import { downloadFile } from '../../utils/files.js'
import { useToast } from '../../components/Toast.jsx'

const PRIORITY_STYLE = {
  HIGH: 'bg-red-100 text-red-700',
  MEDIUM: 'bg-amber-100 text-amber-700',
  LOW: 'bg-slate-100 text-slate-600',
}

export default function Announcements() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const toast = useToast()

  useEffect(() => {
    api.get('/student/announcements').then((r) => setItems(r.data))
      .catch(() => toast.error('Failed to load announcements'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="text-slate-500">Loading…</div>

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-950">Announcements</h1>
        <p className="text-sm text-slate-500">College-wide and department announcements</p>
      </div>
      {items.length === 0 ? (
        <div className="bg-white rounded-xl border border-blue-100 p-8 text-center text-slate-400">
          No announcements published yet.
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((a) => (
            <div key={a.id} className="bg-white rounded-xl border border-blue-100 shadow-sm p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-semibold text-navy-950">{a.title}</h3>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${PRIORITY_STYLE[a.priority] || PRIORITY_STYLE.LOW}`}>
                      {a.priority}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-600 whitespace-pre-line">{a.description}</p>
                  <div className="mt-3 text-xs text-slate-400 flex flex-wrap gap-x-4">
                    <span>By {a.publishedByName}</span>
                    <span>{a.departmentName}</span>
                    {a.targetSemester && <span>Semester {a.targetSemester}</span>}
                    <span>{a.publishedAt ? new Date(a.publishedAt).toLocaleDateString() : ''}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
