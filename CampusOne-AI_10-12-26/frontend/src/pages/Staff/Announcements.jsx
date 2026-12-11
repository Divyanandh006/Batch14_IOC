import { useEffect, useState } from 'react'
import api from '../../services/api.js'
import { useToast } from '../../components/Toast.jsx'
import { useAuth } from '../../context/AuthContext.jsx'

const PRIORITY_STYLE = { HIGH: 'bg-red-100 text-red-700', MEDIUM: 'bg-amber-100 text-amber-700', LOW: 'bg-slate-100 text-slate-600' }

export default function StaffAnnouncements() {
  const [items, setItems] = useState([])
  const [departments, setDepartments] = useState([])
  const [form, setForm] = useState({ title: '', description: '', departmentId: '', targetSemester: '', priority: 'MEDIUM' })
  const [file, setFile] = useState(null)
  const [publishing, setPublishing] = useState(false)
  const toast = useToast()
  const { user } = useAuth()

  const load = () => {
    api.get('/staff/announcements').then((r) => setItems(r.data)).catch(() => {})
    api.get('/staff/departments').then((r) => setDepartments(r.data)).catch(() => {})
  }
  useEffect(load, [])

  const canDelete = (a) =>
    user?.role === 'HOD' || (a.publishedById && user?.id === a.publishedById)

  const remove = async (a) => {
    if (!window.confirm(`Delete announcement "${a.title}"? This cannot be undone.`)) return
    try {
      await api.delete(`/staff/announcements/${a.id}`)
      toast.success('Announcement deleted')
      load()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed')
    }
  }

  const publish = async (e) => {
    e.preventDefault()
    if (!form.title || !form.description) { toast.error('Title and description required'); return }
    setPublishing(true)
    try {
      let attachmentPath = null, attachmentName = null
      if (file) {
        const fd = new FormData(); fd.append('file', file)
        const { data: up } = await api.post('/staff/uploads', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
        attachmentPath = up.path; attachmentName = up.fileName
      }
      await api.post('/staff/announcements', {
        title: form.title, description: form.description,
        departmentId: form.departmentId ? Number(form.departmentId) : null,
        targetSemester: form.targetSemester ? Number(form.targetSemester) : null,
        priority: form.priority,
        attachmentPath, attachmentName,
      })
      toast.success('Announcement published')
      setForm({ title: '', description: '', departmentId: '', targetSemester: '', priority: 'MEDIUM' })
      setFile(null)
      load()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Publish failed')
    } finally { setPublishing(false) }
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-navy-950">Announcements</h1>
        <p className="text-sm text-slate-500">Publish announcements to your department</p>
      </div>

      <form onSubmit={publish} className="bg-white rounded-xl border border-blue-100 shadow-sm p-6 space-y-4">
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-500 mb-1">Title *</label>
            <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-500 mb-1">Description *</label>
            <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} required className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Target Department</label>
            <select value={form.departmentId} onChange={(e) => setForm({ ...form, departmentId: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white">
              <option value="">My department (default)</option>
              {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Target Semester</label>
            <input type="number" min="1" max="12" value={form.targetSemester} onChange={(e) => setForm({ ...form, targetSemester: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" placeholder="All semesters" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Priority</label>
            <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white">
              <option>LOW</option><option>MEDIUM</option><option>HIGH</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Attachment (optional)</label>
            <input type="file" onChange={(e) => setFile(e.target.files[0])} className="w-full text-sm text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-navy-50 file:text-navy-700 file:text-sm file:font-medium" />
          </div>
        </div>
        <button type="submit" disabled={publishing}
          className="px-5 py-2.5 rounded-lg bg-navy-600 text-white text-sm font-semibold hover:bg-navy-700 disabled:opacity-50">
          {publishing ? 'Publishing…' : 'Publish Announcement'}
        </button>
      </form>

      <div className="space-y-4">
        <h2 className="font-semibold text-navy-950">Published Announcements</h2>
        {items.length === 0 ? (
          <p className="text-sm text-slate-400">No announcements yet.</p>
        ) : items.map((a) => (
          <div key={a.id} className="bg-white rounded-xl border border-blue-100 shadow-sm p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-navy-950">{a.title}</h3>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${PRIORITY_STYLE[a.priority]}`}>{a.priority}</span>
              </div>
              {canDelete(a) && (
                <button onClick={() => remove(a)}
                  className="text-xs px-3 py-1.5 rounded-lg border border-red-300 text-red-600 font-medium hover:bg-red-50 whitespace-nowrap">
                  Delete
                </button>
              )}
            </div>
            <p className="mt-1 text-sm text-slate-600 whitespace-pre-line">{a.description}</p>
            <div className="mt-2 text-xs text-slate-400">
              {a.departmentName} {a.targetSemester ? `· Sem ${a.targetSemester}` : ''} · {a.publishedByName} · {a.publishedAt ? new Date(a.publishedAt).toLocaleDateString() : ''}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
