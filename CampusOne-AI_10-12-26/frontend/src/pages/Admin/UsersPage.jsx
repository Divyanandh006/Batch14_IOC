import { useEffect, useState, useCallback } from 'react'
import api from '../../services/api.js'
import { useToast } from '../../components/Toast.jsx'
import Modal from '../../components/Modal.jsx'
import UserProfileModal from './UserProfileModal.jsx'
import CredentialModal from '../../components/CredentialModal.jsx'
import { useAuth } from '../../context/AuthContext.jsx'

export default function UsersPage({ role, title }) {
  const [users, setUsers] = useState({ content: [], totalPages: 0, totalElements: 0 })
  const [departments, setDepartments] = useState([])
  const [search, setSearch] = useState('')
  const [deptFilter, setDeptFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(0)
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState(null)
  const [editForm, setEditForm] = useState({})
  const [deleting, setDeleting] = useState(null)
  const [deleteBusy, setDeleteBusy] = useState(false)
  const [checkedIds, setCheckedIds] = useState(new Set())
  const [showBulkDelete, setShowBulkDelete] = useState(false)
  const [bulkBusy, setBulkBusy] = useState(false)
  const [viewing, setViewing] = useState(null) // details payload
  const [viewLoading, setViewLoading] = useState(false)
  const [credUserId, setCredUserId] = useState(null)
  const toast = useToast()
  const { user: me } = useAuth()

  const endpoint = role === 'STUDENT' ? '/admin/students' : role === 'STAFF' ? '/admin/staff' : '/admin/users'

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params = { page, size: 15 }
      if (search) params.search = search
      if (deptFilter) params.departmentId = deptFilter
      if (statusFilter) params.status = statusFilter
      const { data } = await api.get(endpoint, { params })
      setUsers(data)
      setCheckedIds(new Set())
    } catch (e) {
      toast.error('Failed to load users')
    } finally {
      setLoading(false)
    }
  }, [endpoint, page, search, deptFilter, statusFilter, toast])

  useEffect(() => { load() }, [load])
  useEffect(() => {
    api.get('/admin/departments').then((r) => setDepartments(r.data)).catch(() => {})
  }, [])

  const openEdit = (u) => {
    setSelected(u)
    setEditForm({ name: u.name, initial: u.initial || '', admissionYear: u.admissionYear || '' })
  }

  const saveEdit = async () => {
    try {
      const payload = { name: editForm.name, initial: editForm.initial || null, admissionYear: editForm.admissionYear || null }
      await api.put(`/admin/users/${selected.id}`, payload)
      toast.success('User updated')
      setSelected(null)
      load()
    } catch (e) {
      toast.error(e.response?.data?.message || 'Update failed')
    }
  }

  const toggleStatus = async (u) => {
    const next = u.accountStatus === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'
    try {
      await api.patch(`/admin/users/${u.id}/status`, { status: next })
      toast.success(`Account ${next === 'ACTIVE' ? 'activated' : 'deactivated'}`)
      load()
    } catch (e) {
      toast.error('Status update failed')
    }
  }

  const toggleCheck = (id) => {
    setCheckedIds((s) => {
      const n = new Set(s)
      if (n.has(id)) n.delete(id); else n.add(id)
      return n
    })
  }

  const deletable = users.content.filter((u) => u.id !== me?.id && u.role !== 'ADMIN')
  const allChecked = deletable.length > 0 && deletable.every((u) => checkedIds.has(u.id))
  const toggleAll = () => {
    setCheckedIds(allChecked ? new Set() : new Set(deletable.map((u) => u.id)))
  }

  const selectedUsers = users.content.filter((u) => checkedIds.has(u.id))

  const confirmBulkDelete = async () => {
    setBulkBusy(true)
    try {
      const ids = users.content
        .filter((u) => checkedIds.has(u.id) && u.id !== me?.id && u.role !== 'ADMIN')
        .map((u) => u.id)
      const { data } = await api.post('/admin/users/bulk-delete', { ids })
      const ok = data.filter((r) => r.success).length
      const failed = data.filter((r) => !r.success)
      if (failed.length) {
        toast.error(`${ok} deleted, ${failed.length} failed: ${failed.map((f) => f.message || 'error').join('; ')}`)
      } else {
        toast.success(`${ok} account(s) deleted`)
      }
      setCheckedIds(new Set())
      setShowBulkDelete(false)
      load()
    } catch (e) {
      toast.error(e.response?.data?.message || 'Bulk delete failed')
    } finally {
      setBulkBusy(false)
    }
  }

  const openView = async (u) => {
    setViewLoading(true)
    setViewing({ loading: true, name: u.name, email: u.email })
    try {
      const { data } = await api.get(`/admin/users/${u.id}/details`)
      setViewing(data)
    } catch (e) {
      setViewing(null)
      toast.error(e.response?.data?.message || 'Could not load profile')
    } finally {
      setViewLoading(false)
    }
  }

  const confirmDelete = async () => {
    if (!deleting) return
    setDeleteBusy(true)
    try {
      await api.delete(`/admin/users/${deleting.id}`)
      toast.success(`${deleting.name}'s account deleted`)
      setDeleting(null)
      if (selected?.id === deleting.id) setSelected(null)
      load()
    } catch (e) {
      toast.error(e.response?.data?.message || 'Delete failed')
    } finally {
      setDeleteBusy(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy-950">{title}</h1>
          <p className="text-sm text-slate-500">{users.totalElements} account{users.totalElements === 1 ? '' : 's'}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {checkedIds.size > 0 && (
            <button onClick={() => setShowBulkDelete(true)}
              className="px-4 py-2 rounded-lg bg-red-600 text-white text-sm font-semibold hover:bg-red-700">
              Delete Selected ({checkedIds.size})
            </button>
          )}
          <input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(0) }}
            placeholder="Search name or email…"
            className="px-3 py-2 rounded-lg border border-slate-300 text-sm focus:border-navy-500 focus:ring-2 focus:ring-navy-200 outline-none w-56"
          />
          <select
            value={deptFilter}
            onChange={(e) => { setDeptFilter(e.target.value); setPage(0) }}
            className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
          >
            <option value="">All departments</option>
            {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(0) }}
            className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
          >
            <option value="">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-blue-100 shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs text-slate-500 uppercase">
            <tr>
              <th className="px-4 py-3 w-10">
                <input type="checkbox" checked={allChecked} onChange={toggleAll}
                  className="w-4 h-4 accent-navy-700" title="Select all" />
              </th>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email (Login ID)</th>
              <th className="px-4 py-3">Department</th>
              <th className="px-4 py-3">Year</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan="7" className="px-4 py-8 text-center text-slate-400">Loading…</td></tr>
            ) : users.content.length === 0 ? (
              <tr><td colSpan="7" className="px-4 py-8 text-center text-slate-400">No users found</td></tr>
            ) : users.content.map((u) => (
              <tr key={u.id} className={`hover:bg-slate-50 ${checkedIds.has(u.id) ? 'bg-blue-50/60' : ''}`}>
                <td className="px-4 py-3">
                  <input type="checkbox" checked={checkedIds.has(u.id)} onChange={() => toggleCheck(u.id)}
                    disabled={u.id === me?.id || u.role === 'ADMIN'}
                    className="w-4 h-4 accent-navy-700 disabled:opacity-30" />
                </td>
                <td className="px-4 py-3 font-medium text-slate-800">{u.name}</td>
                <td className="px-4 py-3 font-mono text-xs text-slate-600">{u.email}</td>
                <td className="px-4 py-3 text-slate-600">{u.departmentName || '—'}</td>
                <td className="px-4 py-3 text-slate-600">{u.admissionYear || '—'}</td>
                <td className="px-4 py-3">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                    u.accountStatus === 'ACTIVE' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
                  }`}>{u.accountStatus}</span>
                </td>
                <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                  <button onClick={() => openView(u)} className="text-slate-600 hover:underline text-xs font-medium">View</button>
                  <button onClick={() => setCredUserId(u.id)} className="text-amber-700 hover:underline text-xs font-medium">Password</button>
                  <button onClick={() => openEdit(u)} className="text-navy-600 hover:underline text-xs font-medium">Edit</button>
                  <button
                    onClick={() => toggleStatus(u)}
                    className={`text-xs font-medium hover:underline ${u.accountStatus === 'ACTIVE' ? 'text-red-600' : 'text-emerald-600'}`}
                  >
                    {u.accountStatus === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                  </button>
                  {u.id !== me?.id && u.role !== 'ADMIN' && (
                    <button onClick={() => setDeleting(u)} className="text-red-700 hover:underline text-xs font-medium">Delete</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {users.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button disabled={page === 0} onClick={() => setPage(page - 1)}
            className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm disabled:opacity-40">Prev</button>
          <span className="text-sm text-slate-500">Page {page + 1} of {users.totalPages}</span>
          <button disabled={page >= users.totalPages - 1} onClick={() => setPage(page + 1)}
            className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm disabled:opacity-40">Next</button>
        </div>
      )}

      {/* Edit modal */}
      <Modal
        open={!!selected}
        title={`Edit User — ${selected?.name || ''}`}
        onClose={() => setSelected(null)}
        footer={
          <>
            <button onClick={() => setSelected(null)} className="px-4 py-2 rounded-lg border border-slate-300 text-sm">Cancel</button>
            <button onClick={saveEdit} className="px-4 py-2 rounded-lg bg-navy-600 text-white text-sm font-medium hover:bg-navy-700">Save</button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Name</label>
            <input value={editForm.name || ''} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Initial</label>
              <input value={editForm.initial || ''} onChange={(e) => setEditForm({ ...editForm, initial: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Admission Year</label>
              <input type="number" value={editForm.admissionYear || ''} onChange={(e) => setEditForm({ ...editForm, admissionYear: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
            </div>
          </div>
          <div className="text-xs text-slate-400 font-mono">Login email: {selected?.email}</div>
        </div>
      </Modal>

      {/* Delete confirmation */}
      <Modal
        open={!!deleting}
        title="Delete Account"
        onClose={() => setDeleting(null)}
        footer={
          <>
            <button onClick={() => setDeleting(null)} className="px-4 py-2 rounded-lg border border-slate-300 text-sm">Cancel</button>
            <button onClick={confirmDelete} disabled={deleteBusy}
              className="px-4 py-2 rounded-lg bg-red-600 text-white text-sm font-semibold hover:bg-red-700 disabled:opacity-50">
              {deleteBusy ? 'Deleting…' : 'Delete Permanently'}
            </button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          Permanently delete <span className="font-semibold">{deleting?.name}</span> ({deleting?.email})?
          All academic records, profiles and attendance/marks entries owned by this account will be removed.
          This cannot be undone.
        </p>
      </Modal>

      {/* Bulk delete confirmation */}
      <Modal
        open={showBulkDelete}
        title={`Delete ${checkedIds.size} Selected Account${checkedIds.size === 1 ? '' : 's'}`}
        onClose={() => !bulkBusy && setShowBulkDelete(false)}
        footer={
          <>
            <button onClick={() => setShowBulkDelete(false)} disabled={bulkBusy} className="px-4 py-2 rounded-lg border border-slate-300 text-sm">Cancel</button>
            <button onClick={confirmBulkDelete} disabled={bulkBusy}
              className="px-4 py-2 rounded-lg bg-red-600 text-white text-sm font-semibold hover:bg-red-700 disabled:opacity-50">
              {bulkBusy ? 'Deleting…' : 'Delete Permanently'}
            </button>
          </>
        }
      >
        <p className="text-sm text-slate-600 mb-3">
          Permanently delete the following <span className="font-semibold">{checkedIds.size}</span> account(s)?
          All related records will be removed. This cannot be undone.
        </p>
        <ul className="max-h-48 overflow-y-auto text-sm text-slate-700 space-y-1 border border-slate-200 rounded-lg p-3">
          {selectedUsers.map((u) => (
            <li key={u.id} className="flex justify-between">
              <span className="font-medium">{u.name}</span>
              <span className="font-mono text-xs text-slate-500">{u.email}</span>
            </li>
          ))}
        </ul>
      </Modal>


      {/* Profile view modal */}
      {viewLoading || viewing?.loading ? (
        <Modal open onClose={() => setViewing(null)}>
          <p className="text-sm text-slate-400 py-6 text-center">Loading profile�</p>
        </Modal>
      ) : (
        <UserProfileModal viewing={viewing} onClose={() => setViewing(null)} />
      )}

      {/* Default password view */}
      <CredentialModal userId={credUserId} onClose={() => setCredUserId(null)} />
    </div>
  )
}
