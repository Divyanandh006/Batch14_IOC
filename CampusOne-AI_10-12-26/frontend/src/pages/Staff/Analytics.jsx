import { useEffect, useState } from 'react'
import api from '../../services/api.js'

function Bar({ label, value, max }) {
  return (
    <div className="flex items-center gap-3 text-sm">
      <span className="w-40 truncate text-slate-600">{label}</span>
      <div className="flex-1 h-4 bg-slate-100 rounded-full overflow-hidden">
        <div className="h-full bg-navy-500 rounded-full" style={{ width: `${Math.min(100, (value / (max || 1)) * 100)}%` }} />
      </div>
      <span className="w-12 text-right font-medium text-slate-700">{value}</span>
    </div>
  )
}

export default function Analytics() {
  const [academic, setAcademic] = useState(null)
  const [placement, setPlacement] = useState(null)
  const [tab, setTab] = useState('academic')

  useEffect(() => {
    api.get('/staff/analytics/academic').then((r) => setAcademic(r.data)).catch(() => {})
    api.get('/staff/analytics/placement').then((r) => setPlacement(r.data)).catch(() => {})
  }, [])

  const maxSubj = academic?.subjectAverages ? Math.max(...academic.subjectAverages.map((s) => s.average), 1) : 1
  const maxSkill = placement?.topSkills ? Math.max(...Object.values(placement.topSkills), 1) : 1

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-navy-950">Analytics</h1>
          <p className="text-sm text-slate-500">Department-scoped academic and placement insights</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setTab('academic')} className={`px-4 py-2 rounded-lg text-sm font-medium ${tab === 'academic' ? 'bg-navy-600 text-white' : 'bg-white border border-slate-300 text-slate-600'}`}>Academic</button>
          <button onClick={() => setTab('placement')} className={`px-4 py-2 rounded-lg text-sm font-medium ${tab === 'placement' ? 'bg-navy-600 text-white' : 'bg-white border border-slate-300 text-slate-600'}`}>Placement</button>
        </div>
      </div>

      {tab === 'academic' && (
        !academic ? <div className="text-slate-500">Loading…</div> : (
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl border border-blue-100 shadow-sm p-6">
              <h2 className="font-semibold text-navy-950 mb-4">Students by Semester</h2>
              {Object.keys(academic.studentsBySemester || {}).length === 0 ? <p className="text-sm text-slate-400">No data</p> :
                Object.entries(academic.studentsBySemester).sort().map(([sem, count]) => (
                  <Bar key={sem} label={`Semester ${sem}`} value={count} max={academic.totalStudents} />
                ))}
              <div className="mt-4 text-sm text-slate-500">Total: <b>{academic.totalStudents}</b></div>
            </div>
            <div className="bg-white rounded-xl border border-blue-100 shadow-sm p-6">
              <h2 className="font-semibold text-navy-950 mb-4">Subject-wise Average Internal Marks</h2>
              {academic.subjectAverages?.length ? academic.subjectAverages.map((s) => (
                <Bar key={s.subjectId} label={s.label} value={s.average} max={maxSubj} />
              )) : <p className="text-sm text-slate-400">No marks data yet</p>}
            </div>
            <div className="bg-white rounded-xl border border-blue-100 shadow-sm p-6">
              <h2 className="font-semibold text-navy-950 mb-4">Attendance Distribution</h2>
              {Object.entries(academic.attendanceDistribution || {}).map(([bucket, count]) => (
                <Bar key={bucket} label={bucket} value={count} max={academic.totalStudents} />
              ))}
            </div>
            <div className="bg-white rounded-xl border border-blue-100 shadow-sm p-6">
              <h2 className="font-semibold text-navy-950 mb-4">Top Students</h2>
              {academic.topStudents?.length ? (
                <table className="w-full text-sm">
                  <thead><tr className="text-left text-xs text-slate-400"><th className="pb-2">Student</th><th className="pb-2">Avg %</th><th className="pb-2">Arrears</th></tr></thead>
                  <tbody>
                    {academic.topStudents.slice(0, 8).map((s, i) => (
                      <tr key={i} className="border-t border-slate-50"><td className="py-1.5 font-medium">{s.name}</td><td>{s.average}%</td><td className={s.arrears > 0 ? 'text-red-600' : ''}>{s.arrears}</td></tr>
                    ))}
                  </tbody>
                </table>
              ) : <p className="text-sm text-slate-400">No data</p>}
            </div>
            <div className="bg-white rounded-xl border border-blue-100 shadow-sm p-6 lg:col-span-2">
              <h2 className="font-semibold text-red-700 mb-4">Students Needing Support (&lt;50% avg)</h2>
              {academic.studentsNeedingSupport?.length ? (
                <div className="flex flex-wrap gap-2">
                  {academic.studentsNeedingSupport.map((s, i) => (
                    <span key={i} className="bg-red-50 text-red-700 text-sm px-3 py-1.5 rounded-lg">{s.name} ({s.average}%)</span>
                  ))}
                </div>
              ) : <p className="text-sm text-emerald-600">No students below threshold</p>}
            </div>
          </div>
        )
      )}

      {tab === 'placement' && (
        !placement ? <div className="text-slate-500">Loading…</div> : (
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl border border-blue-100 shadow-sm p-6">
              <h2 className="font-semibold text-navy-950 mb-4">Top Skills</h2>
              {Object.keys(placement.topSkills || {}).length ? Object.entries(placement.topSkills).map(([skill, count]) => (
                <Bar key={skill} label={skill} value={count} max={maxSkill} />
              )) : <p className="text-sm text-slate-400">No skills added yet</p>}
            </div>
            <div className="bg-white rounded-xl border border-blue-100 shadow-sm p-6">
              <h2 className="font-semibold text-navy-950 mb-4">Career Readiness</h2>
              <div className="space-y-2 text-sm">
                <Row label="Total students" value={placement.totalStudents} />
                <Row label="Resumes uploaded" value={placement.resumesUploaded} />
                <Row label="LeetCode profiles" value={placement.leetcodeProfiles} />
                <Row label="LeetCode verified" value={placement.leetcodeVerified} />
                <Row label="SkillRack profiles" value={placement.skillrackProfiles} />
                <Row label="Hackathon participants" value={placement.hackathonParticipants} />
              </div>
            </div>
            <div className="bg-white rounded-xl border border-blue-100 shadow-sm p-6">
              <h2 className="font-semibold text-navy-950 mb-4">Primary Domains</h2>
              {Object.entries(placement.primaryDomains || {}).map(([d, c]) => <Bar key={d} label={d} value={c} max={placement.totalStudents} />)}
            </div>
            <div className="bg-white rounded-xl border border-blue-100 shadow-sm p-6">
              <h2 className="font-semibold text-navy-950 mb-4">Secondary Domains</h2>
              {Object.keys(placement.secondaryDomains || {}).length ? Object.entries(placement.secondaryDomains).map(([d, c]) => <Bar key={d} label={d} value={c} max={placement.totalStudents} />) : <p className="text-sm text-slate-400">No data</p>}
            </div>
          </div>
        )
      )}
    </div>
  )
}

function Row({ label, value }) {
  return <div className="flex justify-between border-b border-slate-50 py-1.5"><span className="text-slate-600">{label}</span><span className="font-semibold">{value}</span></div>
}
