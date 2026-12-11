import { useEffect, useState } from 'react'
import api from '../../services/api.js'
import { downloadFile, openFile } from '../../utils/files.js'
import { useToast } from '../../components/Toast.jsx'

const FILE_ICON = { pdf: '📕', ppt: '📊', pptx: '📊', doc: '📘', docx: '📘' }

export default function Materials() {
  const [items, setItems] = useState([])
  const [semester, setSemester] = useState('')
  const [semesters, setSemesters] = useState([])
  const [loading, setLoading] = useState(true)
  const toast = useToast()

  useEffect(() => {
    api.get('/student/materials').then((r) => {
      setItems(r.data)
      setSemesters([...new Set(r.data.map((m) => m.semester).filter(Boolean))].sort())
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [])

  const filtered = semester ? items.filter((m) => m.semester === Number(semester)) : items

  const handleDownload = async (m) => {
    try {
      const res = await api.get(`/files/material/${m.id}`, { responseType: 'blob' })
      const url = URL.createObjectURL(res.data)
      const a = document.createElement('a'); a.href = url; a.download = m.fileName; a.click()
      URL.revokeObjectURL(url)
    } catch {
      toast.error('Download failed')
    }
  }

  if (loading) return <div className="text-slate-500">Loading…</div>

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy-950">Study Materials</h1>
          <p className="text-sm text-slate-500">PDF, PPT and DOC files uploaded by faculty</p>
        </div>
        {semesters.length > 0 && (
          <select value={semester} onChange={(e) => setSemester(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white">
            <option value="">All semesters</option>
            {semesters.map((s) => <option key={s} value={s}>Semester {s}</option>)}
          </select>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-blue-100 p-8 text-center text-slate-400">
          No study materials published yet.
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {filtered.map((m) => (
            <div key={m.id} className="bg-white rounded-xl border border-blue-100 shadow-sm p-5 flex items-start gap-4">
              <div className="text-3xl">{FILE_ICON[(m.fileName || '').split('.').pop()?.toLowerCase()] || '📄'}</div>
              <div className="flex-1 min-w-0">
                <div className="font-medium text-navy-950 truncate">{m.title}</div>
                {m.description && <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{m.description}</p>}
                <div className="mt-2 text-xs text-slate-400 flex flex-wrap gap-x-3">
                  <span>{m.subjectCode || 'General'}</span>
                  <span>Sem {m.semester}</span>
                  <span>{m.uploadedByName}</span>
                  <span>{m.createdAt ? new Date(m.createdAt).toLocaleDateString() : ''}</span>
                </div>
                <button
                  onClick={() => handleDownload(m)}
                  className="mt-3 text-xs font-semibold text-navy-600 hover:text-navy-800"
                >
                  ⬇ Download {m.fileName}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
