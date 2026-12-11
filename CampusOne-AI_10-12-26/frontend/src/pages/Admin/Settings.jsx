import { useAuth } from '../../context/AuthContext.jsx'
import { useToast } from '../../components/Toast.jsx'
import { useNavigate } from 'react-router-dom'

export default function Settings() {
  const { user, logout } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-navy-950">Settings</h1>
        <p className="text-sm text-slate-500">Account and platform configuration</p>
      </div>

      <div className="bg-white rounded-xl border border-blue-100 shadow-sm p-6">
        <h2 className="font-semibold text-navy-950 mb-4">Your Account</h2>
        <dl className="grid sm:grid-cols-2 gap-4 text-sm">
          <div><dt className="text-slate-400">Name</dt><dd className="font-medium text-slate-800">{user?.name}</dd></div>
          <div><dt className="text-slate-400">Email</dt><dd className="font-mono text-slate-800">{user?.email}</dd></div>
          <div><dt className="text-slate-400">Role</dt><dd className="font-medium text-slate-800">{user?.role}</dd></div>
          <div><dt className="text-slate-400">Password change</dt><dd className="text-slate-800">Optional — change anytime</dd></div>
        </dl>
        <div className="mt-5 flex gap-2">
          <button
            onClick={() => navigate('/change-password')}
            className="px-4 py-2 rounded-lg bg-navy-600 text-white text-sm font-medium hover:bg-navy-700"
          >
            Change Password
          </button>
          <button
            onClick={async () => { await logout(); window.location.href = '/login' }}
            className="px-4 py-2 rounded-lg border border-red-300 text-red-600 text-sm font-medium hover:bg-red-50"
          >
            Sign out
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-blue-100 shadow-sm p-6">
        <h2 className="font-semibold text-navy-950 mb-2">Platform Configuration</h2>
        <p className="text-sm text-slate-500 mb-4">
          Backend configuration is managed via environment variables and Spring profiles on the server.
          Refer to <code className="bg-slate-100 px-1.5 py-0.5 rounded text-xs">backend/.env.example</code> for the full list.
        </p>
        <ul className="text-sm text-slate-600 space-y-2 list-disc pl-5">
          <li>JWT secret, token expiry — <code className="text-xs bg-slate-100 px-1 rounded">JWT_SECRET</code></li>
          <li>MySQL connection — <code className="text-xs bg-slate-100 px-1 rounded">DB_*</code></li>
          <li>Gemini API for AI command parsing — <code className="text-xs bg-slate-100 px-1 rounded">GEMINI_API_KEY</code></li>
          <li>SMTP credential delivery — <code className="text-xs bg-slate-100 px-1 rounded">SMTP_*</code></li>
        </ul>
      </div>
    </div>
  )
}
