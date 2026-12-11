import { useEffect, useState } from 'react'
import api from '../services/api.js'
import Modal from './Modal.jsx'
import { useToast } from './Toast.jsx'

const STATUS_LABEL = {
  AVAILABLE: 'Default Password Available',
  CHANGED: 'Password Changed by User',
  UNAVAILABLE: 'Default Password No Longer Available',
}

/** Admin-only view of a user's initial/default password (decrypted on demand). */
export default function CredentialModal({ userId, onClose }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [reissued, setReissued] = useState(null)
  const toast = useToast()

  useEffect(() => {
    if (!userId) return
    setLoading(true)
    api.get(`/admin/users/${userId}/credential`)
      .then((r) => setData(r.data))
      .catch((e) => {
        toast.error(e.response?.data?.message || 'Could not load credential')
        onClose()
      })
      .finally(() => setLoading(false))
  }, [userId]) // eslint-disable-line

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(data.initialPassword)
      toast.success('Password copied')
    } catch {
      toast.error('Copy failed')
    }
  }

  const status = data?.status || 'UNAVAILABLE'

  return (
    <Modal open={!!userId} title="Default Password" onClose={onClose}>
      {loading || !data ? (
        <p className="text-sm text-slate-400 py-6 text-center">Loading…</p>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div><div className="text-xs text-slate-400">Name</div><div className="font-medium">{data.name}</div></div>
            <div><div className="text-xs text-slate-400">Role</div><div className="font-medium">{data.role}</div></div>
            <div className="col-span-2"><div className="text-xs text-slate-400">Email / Login ID</div><div className="font-mono text-xs">{data.email}</div></div>
            <div className="col-span-2"><div className="text-xs text-slate-400">Department</div><div className="font-medium">{data.department || '—'}</div></div>
          </div>

          <div className={`rounded-lg px-4 py-3 text-sm font-medium ${
            status === 'AVAILABLE' ? 'bg-emerald-50 text-emerald-700'
            : status === 'CHANGED' ? 'bg-blue-50 text-blue-700'
            : 'bg-slate-100 text-slate-500'
          }`}>
            {STATUS_LABEL[status] || status}
          </div>

          {status === 'AVAILABLE' && data.initialPassword && (
            <div className="flex items-center gap-2">
              <code className="flex-1 px-3 py-2 rounded-lg bg-slate-100 font-mono text-sm select-all">{data.initialPassword}</code>
              <button onClick={copy} className="px-4 py-2 rounded-lg bg-navy-600 text-white text-sm font-medium hover:bg-navy-700 whitespace-nowrap">
                Copy
              </button>
            </div>
          )}
          {status !== 'AVAILABLE' && (
            <div className="space-y-3">
              <p className="text-xs text-slate-400">
                {status === 'CHANGED'
                  ? 'The user has changed their password. The initial password is permanently deleted and cannot be recovered.'
                  : 'No securely stored initial password exists for this account.'}
              </p>
              <ReissueButton userId={userId} onDone={(pw) => {
                setReissued(pw)
                setData((d) => d ? { ...d, status: 'AVAILABLE', initialPassword: pw } : d)
              }} />
            </div>
          )}
          {reissued && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3">
              <div className="text-xs font-semibold text-amber-800 mb-1">New credential reissued — shown once</div>
              <div className="flex items-center gap-2">
                <code className="flex-1 px-3 py-2 rounded-lg bg-white font-mono text-sm select-all">{reissued}</code>
                <button onClick={async () => { await navigator.clipboard.writeText(reissued); toast.success('Copied') }}
                  className="px-4 py-2 rounded-lg bg-navy-600 text-white text-sm font-medium hover:bg-navy-700 whitespace-nowrap">Copy</button>
              </div>
            </div>
          )}
        </div>
      )}
    </Modal>
  )
}

/** Admin-confirmed credential reissue for accounts with no viewable initial password. */
function ReissueButton({ userId, onDone }) {
  const [busy, setBusy] = useState(false)
  const toast = useToast()

  const reissue = async () => {
    if (!window.confirm('Reissue a new temporary password for this account? The current password will stop working and the new one will be shown once.')) return
    setBusy(true)
    try {
      const { data } = await api.post(`/admin/users/${userId}/reset-password`)
      toast.success('Credential reissued')
      onDone(data.temporaryPassword)
    } catch (e) {
      toast.error(e.response?.data?.message || 'Reissue failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <button onClick={reissue} disabled={busy}
      className="text-xs px-3 py-1.5 rounded-lg bg-amber-600 text-white hover:bg-amber-700 font-medium disabled:opacity-50">
      {busy ? 'Reissuing…' : 'Reissue Credential'}
    </button>
  )
}
