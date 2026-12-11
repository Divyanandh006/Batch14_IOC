import { Link } from 'react-router-dom'
import Navbar from '../../components/Navbar.jsx'
import heroCampus from '../../assets/hero-campus.svg'

const features = [
  {
    title: 'AI Account Generator',
    desc: 'Create student and staff accounts using natural language commands — the AI understands names, departments, roles and admission years.',
  },
  {
    title: 'Bulk Excel Upload',
    desc: 'Onboard hundreds of accounts at once with Excel files, row-level validation, duplicate detection and instant reports.',
  },
  {
    title: 'Smart Email Usernames',
    desc: 'Automatic login email generation following SECE conventions — no separate IDs to remember.',
  },
  {
    title: 'Secure by Design',
    desc: 'JWT authentication, BCrypt hashing, role-based access, audit logs and forced password change on first login.',
  },
]

export default function Home() {
  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      {/* Hero */}
      <section className="relative">
        <div className="absolute inset-0">
          <img src={heroCampus} alt="Sri Eshwar College of Engineering campus" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-navy-950/80 via-navy-900/60 to-navy-800/30" />
        </div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-28 lg:py-40">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 bg-white/10 border border-white/20 rounded-full px-4 py-1.5 text-sm text-blue-100 mb-6">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Sri Eshwar College of Engineering
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-white leading-tight">
              CampusOne <span className="text-blue-300">AI</span>
            </h1>
            <p className="mt-4 text-xl text-blue-100 font-medium">
              Your Campus. One Intelligent Platform.
            </p>
            <p className="mt-4 text-blue-100/90 leading-relaxed">
              CampusOne AI is an intelligent campus administration platform that automates
              student and staff account management, powered by AI-driven commands and bulk
              processing — built for Sri Eshwar College of Engineering.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                to="/login"
                className="px-7 py-3 rounded-lg bg-white text-navy-800 font-semibold hover:bg-blue-50 transition-colors shadow-lg"
              >
                Login to Portal
              </Link>
              <a
                href="#features"
                className="px-7 py-3 rounded-lg border border-white/40 text-white font-semibold hover:bg-white/10 transition-colors"
              >
                Learn More
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-20 bg-gradient-to-b from-blue-50 to-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <h2 className="text-3xl font-bold text-navy-950">Intelligent Campus Services</h2>
            <p className="mt-3 text-slate-600 max-w-2xl mx-auto">
              Everything administration needs, unified in one platform.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((f) => (
              <div
                key={f.title}
                className="bg-white rounded-xl p-6 shadow-sm border border-blue-100 hover:shadow-md hover:border-blue-200 transition-all"
              >
                <h3 className="font-semibold text-navy-900 mb-2">{f.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-navy-950 text-blue-200 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <div className="font-bold text-white">CampusOne AI</div>
            <div className="text-sm">Sri Eshwar College of Engineering</div>
          </div>
          <div className="text-sm text-blue-300/70">
            &copy; {new Date().getFullYear()} CampusOne AI. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  )
}
