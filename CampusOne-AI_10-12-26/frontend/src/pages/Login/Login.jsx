import { useState } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import Navbar from '../../components/Navbar.jsx'
import { useToast } from '../../components/Toast.jsx'

const roles = [
  { key: 'STUDENT', label: 'Student', desc: 'Student portal access' },
  { key: 'STAFF', label: 'Staff', desc: 'Faculty & staff portal' },
  { key: 'HOD', label: 'HOD', desc: 'Department Head Portal' },
  { key: 'ADMIN', label: 'Admin', desc: 'Administration dashboard' },
]

export default function Login() {
  const [searchParams] = useSearchParams()
  const initialRole = searchParams.get('role') || 'ADMIN'
  const [selectedRole, setSelectedRole] = useState(
    roles.some((r) => r.key === initialRole) ? initialRole : 'ADMIN',
  )
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const { login, loading } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      const user = await login(email, password)
      toast.success(`Welcome, ${user.name}`)
      if (user.role === 'ADMIN') {
        navigate('/admin/dashboard')
      } else if (user.role === 'STUDENT') {
        navigate('/student/dashboard')
      } else if (user.role === 'HOD') {
        navigate('/hod/dashboard')
      } else {
        navigate('/staff/dashboard')
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed. Check your credentials.')
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-100 flex flex-col">
      <Navbar />
      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          <div className="bg-white rounded-2xl shadow-xl border border-blue-100 p-8">
            <div className="text-center mb-8">
              <div className="w-14 h-14 mx-auto rounded-xl bg-gradient-to-br from-navy-600 to-navy-800 flex items-center justify-center text-white font-bold text-xl mb-4">
                CO
              </div>
              <h1 className="text-2xl font-bold text-navy-950">Sign in to CampusOne AI</h1>
              <p className="text-sm text-slate-500 mt-1">Sri Eshwar College of Engineering</p>
            </div>

            {/* Role selector */}
            <div className="grid grid-cols-4 gap-2 mb-6">
              {roles.map((r) => (
                <button
                  key={r.key}
                  type="button"
                  onClick={() => setSelectedRole(r.key)}
                  className={`px-3 py-3 rounded-lg border text-sm font-medium transition-colors ${
                    selectedRole === r.key
                      ? 'border-navy-600 bg-navy-50 text-navy-800'
                      : 'border-slate-200 text-slate-600 hover:border-slate-300'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
            <p className="text-xs text-slate-400 -mt-4 mb-6 text-center">
              {roles.find((r) => r.key === selectedRole)?.desc}
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Email address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@sece.ac.in"
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:border-navy-500 focus:ring-2 focus:ring-navy-200 outline-none transition"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:border-navy-500 focus:ring-2 focus:ring-navy-200 outline-none transition"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-lg bg-navy-600 text-white font-semibold hover:bg-navy-700 disabled:opacity-60 transition-colors"
              >
                {loading ? 'Signing in…' : `Sign in as ${roles.find((r) => r.key === selectedRole)?.label}`}
              </button>
            </form>

            <p className="mt-6 text-center text-xs text-slate-400">
              Role selection is informational — the account's actual role is verified by the server.
            </p>
          </div>
          <p className="text-center mt-6 text-sm text-slate-500">
            <Link to="/" className="text-navy-600 hover:underline">&larr; Back to home</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
