import { useEffect, useState } from 'react'
import api from '../../services/api.js'
import { useToast } from '../../components/Toast.jsx'

export default function StaffMaterials() {
  const [mine, setMine] = useState([])
  const [departments, setDepartments] = useState([])
  const [subjects, setSubjects] = useState([])
  const [form, setForm] = useState({ title: '', description: '', departmentId: '', semester: '', subjectId: '' })
  const [file, setFile] = useState(null)
  const [uploading, setUploading] = useState(false)
  const toast = useToast()

  const load = () => {
    api.get('/staff/materials/mine').then((r) => setMine(r.data)).catch(() => {})
    api.get('/staff/departments').then((r) => setDepartments(r.data)).catch(() => {})
    api.get('/staff/subjects').then((r) => setSubjects(r.data)).catch(() => {})
  }
  useEffect(load, [])

  const upload = async (e) => {
    e.preventDefault()
    if (!file || !form.title || !form.departmentId || !form.semester) {
      toast.error('Title, department, semester and file are required'); return
    }
    setUploading(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      fd.append('title', form.title)
      fd.append('description', form.description || '')
      fd.append('departmentId', form.departmentId)
      fd.append('semester', form.semester)
      if (form.subjectId) fd.append('subjectId', form.subjectId)
      await api.post('/staff/materials', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      toast.success('Material uploaded')
      setForm({ title: '', description: '', departmentId: '', semester: '', subjectId: '' })
      setFile(null)
      load()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed')
    } finally { setUploading(false) }
  }

  const remove = async (id) => {
    try { await api.delete(`/staff/materials/${id}`); toast.success('Deleted'); load() }
    catch { toast.error('Delete failed') }
  }

  const deptSubjects = subjects.filter((s) => String(s.id) && form.departmentId)

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-navy-950">Study Materials</h1>
        <p className="text-sm text-slate-500">Upload PDF, PPT, DOC files for your students</p>
      </div>

      <form onSubmit={upload} className="bg-white rounded-xl border border-blue-100 shadow-sm p-6 space-y-4">
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-500 mb-1">Title *</label>
            <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-500 mb-1">Description</label>
            <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Department *</label>
            <select value={form.departmentId} onChange={(e) => setForm({ ...form, departmentId: e.target.value, subjectId: '' })} required className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white">
              <option value="">Select…</option>
              {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Semester *</label>
            <input type="number" min="1" max="12" value={form.semester} onChange={(e) => setForm({ ...form, semester: e.target.value })} required className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Subject (optional)</label>
            <select value={form.subjectId} onChange={(e) => setForm({ ...form, subjectId: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white">
              <option value="">General</option>
              {deptSubjects.map((s) => <option key={s.id} value={s.id}>{s.code} — {s.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">File (PDF/PPT/DOC) *</label>
            <input type="file" accept=".pdf,.ppt,.pptx,.doc,.docx" onChange={(e) => setFile(e.target.files[0])} required className="w-full text-sm text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-navy-50 file:text-navy-700 file:text-sm file:font-medium" />
          </div>
        </div>
        <button type="submit" disabled={uploading}
          className="px-5 py-2.5 rounded-lg bg-navy-600 text-white text-sm font-semibold hover:bg-navy-700 disabled:opacity-50">
          {uploading ? 'Uploading…' : 'Upload Material'}
        </button>
      </form>

      <div className="bg-white rounded-xl border border-blue-100 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 font-semibold text-navy-950">My Uploaded Materials</div>
        {mine.length === 0 ? (
          <p className="px-5 py-6 text-sm text-slate-400">You haven't uploaded any materials yet.</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs text-slate-500 uppercase">
              <tr><th className="px-4 py-3">Title</th><th className="px-4 py-3">Dept</th><th className="px-4 py-3">Sem</th><th className="px-4 py-3">Subject</th><th className="px-4 py-3">File</th><th className="px-4 py-3">Date</th><th className="px-4 py-3"></th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {mine.map((m) => (
                <tr key={m.id}>
                  <td className="px-4 py-2 font-medium text-slate-800">{m.title}</td>
                  <td className="px-4 py-2 text-slate-600">{m.departmentName}</td>
                  <td className="px-4 py-2 text-slate-600">{m.semester}</td>
                  <td className="px-4 py-2 text-slate-600">{m.subjectCode || '—'}</td>
                  <td className="px-4 py-2 text-slate-600">{m.fileName}</td>
                  <td className="px-4 py-2 text-xs text-slate-400">{m.createdAt ? new Date(m.createdAt).toLocaleDateString() : ''}</td>
                  <td className="px-4 py-2">
                    <button onClick={() => remove(m.id)} className="text-xs text-red-600 hover:underline font-medium">Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
