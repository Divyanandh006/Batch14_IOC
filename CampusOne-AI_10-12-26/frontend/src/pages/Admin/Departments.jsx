import { useEffect, useState, useCallback } from 'react'
import api from '../../services/api.js'
import { useToast } from '../../components/Toast.jsx'
import Modal from '../../components/Modal.jsx'
import CredentialModal from '../../components/CredentialModal.jsx'

export default function Departments() {
  const [departments, setDepartments] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(null) // {mode:'create'|'edit', dept?}
  const [form, setForm] = useState({ code: '', name: '', active: true })
  const [hodModal, setHodModal] = useState(null) // dept
  const [candidates, setCandidates] = useState([])
  const [hodUserId, setHodUserId] = useState('')
  const [credUserId, setCredUserId] = useState(null)
  const toast = useToast()

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await api.get('/admin/departments')
      setDepartments(data)
    } catch {
      toast.error('Failed to load departments')
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => { load() }, [load])

  const openCreate = () => { setForm({ code: '', name: '', active: true }); setModal('create') }
  const openEdit = (d) => { setForm({ code: d.code, name: d.name, active: d.active }); setModal({ mode: 'edit', dept: d }) }

  const save = async () => {
    try {
      if (modal === 'create') {
        await api.post('/admin/departments', form)
        toast.success('Department created')
      } else {
        await api.put(`/admin/departments/${modal.dept.id}`, form)
        toast.success('Department updated')
      }
      setModal(null)
      load()
    } catch (e) {
      toast.error(e.response?.data?.message || 'Save failed')
    }
  }

  const openHod = async (d) => {
    setHodModal(d); setHodUserId(''); setCandidates([])
    try {
      const { data } = await api.get(`/admin/departments/${d.id}/hod-candidates`)
      setCandidates(data)
    } catch { toast.error('Failed to load candidates') }
  }

  const assignHod = async () => {
    if (!hodUserId) { toast.error('Select a staff member'); return }
    try {
      await api.post(`/admin/departments/${hodModal.id}/hod`, { userId: Number(hodUserId) })
      toast.success(`HOD assigned for ${hodModal.code}`)
      setHodModal(null); load()
    } catch (e) { toast.error(e.response?.data?.message || 'Assignment failed') }
  }

  const toggleActive = async (d) => {
    try {
      await api.patch(`/admin/departments/${d.id}/status`, { active: !d.active })
      toast.success(`Department ${!d.active ? 'activated' : 'deactivated'}`)
      load()
    } catch {
      toast.error('Update failed')
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-navy-950">Departments</h1>
          <p className="text-sm text-slate-500">Department codes are used for email generation</p>
        </div>
        <button onClick={openCreate} className="px-4 py-2 rounded-lg bg-navy-600 text-white text-sm font-medium hover:bg-navy-700">
          + Add Department
        </button>
      </div>

      <div className="bg-white rounded-xl border border-blue-100 shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs text-slate-500 uppercase">
            <tr><th className="px-4 py-3">Code</th><th className="px-4 py-3">Name</th><th className="px-4 py-3">HOD</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Actions</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan="4" className="px-4 py-8 text-center text-slate-400">Loading…</td></tr>
            ) : departments.map((d) => (
              <tr key={d.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-mono font-semibold text-navy-800">{d.code}</td>
                <td className="px-4 py-3 text-slate-700">{d.name}</td>
                <td className="px-4 py-3">
                  {d.hodName ? (
                    <div>
                      <div className="text-sm text-slate-700">{d.hodName}</div>
                      <div className="text-xs text-slate-400 font-mono">{d.hodEmail}</div>
                      <button onClick={() => setCredUserId(d.hodId)} className="text-amber-700 hover:underline text-xs font-medium mt-0.5">View Password</button>
                    </div>
                  ) : <span className="text-xs text-amber-600">Not assigned</span>}
                </td>
                <td className="px-4 py-3">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${d.active ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                    {d.active ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="px-4 py-3 text-right space-x-2">
                  <button onClick={() => openHod(d)} className="text-violet-600 hover:underline text-xs font-medium">{d.hodId ? 'Change HOD' : 'Assign HOD'}</button>
                  <button onClick={() => openEdit(d)} className="text-navy-600 hover:underline text-xs font-medium">Edit</button>
                  <button onClick={() => toggleActive(d)} className={`text-xs font-medium hover:underline ${d.active ? 'text-red-600' : 'text-emerald-600'}`}>
                    {d.active ? 'Deactivate' : 'Activate'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal
        open={!!modal}
        title={modal === 'create' ? 'Add Department' : `Edit Department — ${modal?.dept?.name || ''}`}
        onClose={() => setModal(null)}
        footer={
          <>
            <button onClick={() => setModal(null)} className="px-4 py-2 rounded-lg border border-slate-300 text-sm">Cancel</button>
            <button onClick={save} className="px-4 py-2 rounded-lg bg-navy-600 text-white text-sm font-medium hover:bg-navy-700">Save</button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Code</label>
            <input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
              placeholder="e.g. AIML" maxLength={20}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono uppercase" />
            <p className="text-xs text-slate-400 mt-1">Alphanumeric code used in generated emails</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Name</label>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Artificial Intelligence and Machine Learning"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
          </div>
          {modal !== 'create' && (
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} />
              Active
            </label>
          )}
        </div>
      </Modal>

      {/* Assign HOD modal */}
      <Modal
        open={!!hodModal}
        title={`Assign HOD — ${hodModal?.code || ''}`}
        onClose={() => setHodModal(null)}
        footer={
          <>
            <button onClick={() => setHodModal(null)} className="px-4 py-2 rounded-lg border border-slate-300 text-sm">Cancel</button>
            <button onClick={assignHod} className="px-4 py-2 rounded-lg bg-violet-600 text-white text-sm font-medium hover:bg-violet-700">Assign HOD</button>
          </>
        }
      >
        <div className="space-y-3">
          <p className="text-sm text-slate-500">
            {hodModal?.hodName
              ? `Current HOD: ${hodModal.hodName} (${hodModal.hodEmail}). Assigning a new HOD will demote the previous one to STAFF.`
              : 'Select a STAFF or HOD account to become the Head of Department. Only one active HOD per department is allowed.'}
          </p>
          <select value={hodUserId} onChange={(e) => setHodUserId(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white">
            <option value="">— Select staff member —</option>
            {candidates.map((c) => (
              <option key={c.id} value={c.id}>{c.name} — {c.email} ({c.role}{c.department ? `, ${c.department}` : ''})</option>
            ))}
          </select>
          {!candidates.length && <p className="text-xs text-slate-400">No eligible accounts. Create a STAFF account first via Account Creation.</p>}
        </div>
      </Modal>

      <CredentialModal userId={credUserId} onClose={() => setCredUserId(null)} />
    </div>
  )
}
