import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useToast } from '../components/Toast.jsx'

export default function ChangePassword() {
  const [currentPassword, setCurrent] = useState('')
  const [newPassword, setNew] = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)
  const { user, setUser, logout } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()

  const dashboardFor = (role) =>
    role === 'ADMIN' ? '/admin/dashboard'
    : role === 'HOD' ? '/hod/dashboard'
    : role === 'STAFF' ? '/staff/dashboard'
    : '/student/dashboard'

  const submit = async (e) => {
    e.preventDefault()
    if (newPassword.length < 8) { toast.error('New password must be at least 8 characters'); return }
    if (newPassword !== confirm) { toast.error('New passwords do not match'); return }
    if (newPassword === currentPassword) { toast.error('New password must differ from the current one'); return }
    setLoading(true)
    try {
      await api.post('/auth/change-password', { currentPassword, newPassword })
      // Refresh tokens were revoked server-side; keep the access token session
      // and mark the stored user so the first-login gate opens.
      const updated = { ...user, mustChangePassword: false }
      localStorage.setItem('user', JSON.stringify(updated))
      setUser(updated)
      toast.success('Password changed successfully')
      navigate(dashboardFor(user?.role), { replace: true })
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not change password')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-100 flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-2xl shadow-xl border border-blue-100 p-8">
          <div className="text-center mb-6">
            <h1 className="text-2xl font-bold text-navy-950">Change Password</h1>
            <p className="text-sm text-slate-500 mt-1">Update your account password.</p>
          </div>
          <form onSubmit={submit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Current Password</label>
              <input type="password" required value={currentPassword}
                onChange={(e) => setCurrent(e.target.value)}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:border-navy-500 focus:ring-2 focus:ring-navy-200 outline-none transition" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">New Password</label>
              <input type="password" required minLength={8} value={newPassword}
                onChange={(e) => setNew(e.target.value)}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:border-navy-500 focus:ring-2 focus:ring-navy-200 outline-none transition" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Confirm New Password</label>
              <input type="password" required minLength={8} value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:border-navy-500 focus:ring-2 focus:ring-navy-200 outline-none transition" />
            </div>
            <button type="submit" disabled={loading}
              className="w-full py-3 rounded-lg bg-navy-600 text-white font-semibold hover:bg-navy-700 disabled:opacity-60 transition-colors">
              {loading ? 'Updating…' : 'Change Password'}
            </button>
          </form>
          <button onClick={async () => { await logout(); navigate('/login') }}
            className="mt-4 w-full text-center text-xs text-slate-400 hover:text-slate-600">
            Sign out
          </button>
        </div>
      </div>
    </div>
  )
}
