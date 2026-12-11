import { useAuth } from '../context/AuthContext.jsx'
import Navbar from '../components/Navbar.jsx'

export default function PlaceholderDashboard() {
  const { user, logout } = useAuth()
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-white">
      <Navbar />
      <div className="max-w-2xl mx-auto px-4 py-24 text-center">
        <div className="bg-white rounded-2xl shadow-lg border border-blue-100 p-10">
          <div className="w-16 h-16 mx-auto rounded-full bg-navy-100 flex items-center justify-center text-3xl mb-6">
            🚧
          </div>
          <h1 className="text-2xl font-bold text-navy-950">Dashboard coming soon</h1>
          <p className="mt-3 text-slate-600">
            Hello <span className="font-semibold">{user?.name}</span>, your {user?.role?.toLowerCase()} dashboard
            will be available in the next development phase.
          </p>
          <p className="mt-2 text-sm text-slate-400">
            You are signed in as <span className="font-mono">{user?.email}</span>
          </p>
          <button
            onClick={logout}
            className="mt-8 px-6 py-2.5 rounded-lg bg-navy-600 text-white font-medium hover:bg-navy-700"
          >
            Sign out
          </button>
        </div>
      </div>
    </div>
  )
}
