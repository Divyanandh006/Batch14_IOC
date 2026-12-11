import { useEffect, useState } from 'react'
import api from '../../services/api.js'
import { useToast } from '../../components/Toast.jsx'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'

const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8]
const YEARS = [2020, 2021, 2022, 2023, 2024, 2025, 2026]

export default function CollegeReport() {
  const [departments, setDepartments] = useState([])
  const [departmentId, setDepartmentId] = useState('')
  const [admissionYear, setAdmissionYear] = useState('')
  const [academicYear, setAcademicYear] = useState('')
  const [semester, setSemester] = useState('')
  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(false)
  const toast = useToast()

  useEffect(() => {
    api.get('/admin/departments').then((r) => setDepartments(r.data)).catch(() => {})
  }, [])

  const load = async () => {
    setLoading(true)
    try {
      const params = {}
      if (departmentId) params.departmentId = departmentId
      if (admissionYear) params.admissionYear = admissionYear
      if (academicYear) params.academicYear = academicYear
      if (semester) params.semester = semester
      const { data } = await api.get('/admin/report/college', { params })
      setReport(data)
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to load report')
    } finally { setLoading(false) }
  }
  useEffect(() => { load() }, []) // eslint-disable-line

  const pct = (v) => (v === null || v === undefined ? '—' : `${v}%`)
  const num = (v) => (v === null || v === undefined ? '—' : v)

  const exportPdf = () => {
    if (!report) return
    const doc = new jsPDF()
    const s = report.summary || {}
    const sp = report.studentPerformance || {}
    const sf = report.staffPerformance || {}
    const rd = report.readiness || {}
    const tr = report.trends || {}

    doc.setFontSize(18); doc.text('CampusOne-AI — College Performance Report', 14, 18)
    doc.setFontSize(10); doc.setTextColor(100)
    doc.text(`Generated: ${new Date(report.generatedAt).toLocaleString()}`, 14, 25)
    doc.text(`Filters: Dept=${departmentId || 'All'} | Batch=${admissionYear || 'All'} | Sem=${semester || 'All'} | AY=${academicYear || 'All'}`, 14, 30)

    doc.setFontSize(13); doc.setTextColor(20); doc.text('Overall College Summary', 14, 40)
    autoTable(doc, {
      startY: 43, head: [['Metric', 'Value']],
      body: [
        ['Total Students', s.totalStudents], ['Total Staff', s.totalStaff],
        ['Active Departments', s.totalDepartments], ['Total Accounts', s.totalAccounts],
        ['Profiles Completed', s.studentProfilesCompleted], ['Resumes Uploaded', s.resumesUploaded],
        ['Students with Academic Records', s.studentsWithAcademicRecords],
      ],
      theme: 'grid', headStyles: { fillColor: [15, 42, 82] }, styles: { fontSize: 9 },
    })

    doc.text('Department-wise Performance', 14, (doc.lastAutoTable?.finalY || 60) + 10)
    autoTable(doc, {
      startY: (doc.lastAutoTable?.finalY || 60) + 13,
      head: [['Dept', 'Students', 'Staff', 'Avg Score %', 'Pass %', 'Avg Att %', 'Arrears', 'Resume %']],
      body: (report.departments || []).map((d) => [d.code, d.students, d.staff, num(d.avgScorePct), num(d.passPct), num(d.avgAttendancePct), d.activeArrears, num(d.resumePct)]),
      theme: 'grid', headStyles: { fillColor: [15, 42, 82] }, styles: { fontSize: 8 },
    })

    let y = (doc.lastAutoTable?.finalY || 60) + 12
    doc.text('Student Performance', 14, y)
    autoTable(doc, {
      startY: y + 3,
      head: [['Metric', 'Value']],
      body: [
        ['Average Score %', num(sp.averageScorePct)], ['Pass %', num(sp.passPct)],
        ['Students Needing Support', sp.supportCount], ['Below 75% Attendance', sp.attendanceBelow75],
        ['Active Arrears', sp.activeArrears],
      ],
      theme: 'grid', headStyles: { fillColor: [15, 42, 82] }, styles: { fontSize: 9 },
    })
    y = (doc.lastAutoTable?.finalY || y) + 10
    if (sp.semesterTrend?.length) {
      doc.text('Semester-wise Average %', 14, y)
      autoTable(doc, {
        startY: y + 3, head: [['Semester', 'Avg %', 'Entries']],
        body: sp.semesterTrend.map((t) => [t.semester, t.avgPct, t.entries]),
        theme: 'grid', headStyles: { fillColor: [15, 42, 82] }, styles: { fontSize: 8 },
      })
      y = (doc.lastAutoTable?.finalY || y) + 10
    }

    doc.text('Staff Performance (activity counts)', 14, y)
    autoTable(doc, {
      startY: y + 3,
      head: [['Metric', 'Count']],
      body: [
        ['Total Staff', sf.totalStaff], ['Subject Assignments', sf.subjectAssignments],
        ['Timetable Entries', sf.timetableEntries], ['Substitute Assignments', sf.substituteAssignments],
        ['Attendance Marked', sf.attendanceMarked], ['Internal Marks Updated', sf.internalMarksUpdated],
        ['Semester Marks Updated', sf.semesterMarksUpdated], ['Materials Uploaded', sf.materialsUploaded],
        ['Announcements', sf.announcementsPublished],
      ],
      theme: 'grid', headStyles: { fillColor: [15, 42, 82] }, styles: { fontSize: 9 },
    })
    y = (doc.lastAutoTable?.finalY || y) + 10

    doc.text('Placement & Readiness', 14, y)
    autoTable(doc, {
      startY: y + 3,
      head: [['Metric', 'Value']],
      body: [
        ['Resumes Uploaded', `${rd.resumesUploaded ?? '—'} (${rd.resumePct ?? '—'}%)`],
        ['Skill Profiles', `${rd.skillProfiles ?? '—'} (${rd.skillProfilePct ?? '—'}%)`],
        ['Coding Profiles', `${rd.codingProfiles ?? '—'} (${rd.codingProfilePct ?? '—'}%)`],
        ['Certifications', rd.certifications], ['Placed Students', rd.placedStudents],
      ],
      theme: 'grid', headStyles: { fillColor: [15, 42, 82] }, styles: { fontSize: 9 },
    })

    doc.setFontSize(8); doc.setTextColor(120)
    doc.text('All values computed from live MySQL records. Activity counts are administrative workload, not teaching-quality scores.', 14, doc.internal.pageSize.height - 10)
    doc.save(`college-report-${new Date().toISOString().slice(0, 10)}.pdf`)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy-950">College Performance Report</h1>
          <p className="text-sm text-slate-500">Live MySQL aggregations for principal-level review</p>
        </div>
        <button onClick={exportPdf} disabled={!report}
          className="px-4 py-2 rounded-lg bg-navy-600 text-white text-sm font-semibold hover:bg-navy-700 disabled:opacity-50">
          Export PDF
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-blue-100 shadow-sm p-5">
        <div className="grid sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Department</label>
            <select value={departmentId} onChange={(e) => setDepartmentId(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white">
              <option value="">All departments</option>
              {departments.map((d) => <option key={d.id} value={d.id}>{d.code} — {d.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Admission Year</label>
            <select value={admissionYear} onChange={(e) => setAdmissionYear(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white">
              <option value="">All batches</option>
              {YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Semester</label>
            <select value={semester} onChange={(e) => setSemester(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white">
              <option value="">All semesters</option>
              {SEMESTERS.map((s) => <option key={s} value={s}>Sem {s}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Academic Year</label>
            <input value={academicYear} onChange={(e) => setAcademicYear(e.target.value)} placeholder="2025-2026"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
          </div>
        </div>
        <button onClick={load} disabled={loading}
          className="mt-4 px-5 py-2 rounded-lg bg-navy-600 text-white text-sm font-semibold hover:bg-navy-700 disabled:opacity-50">
          {loading ? 'Loading…' : 'Apply Filters'}
        </button>
      </div>

      {loading && <p className="text-slate-500">Loading report…</p>}

      {report && (
        <>
          {/* A. Summary */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            <Card label="Total Students" value={report.summary.totalStudents} />
            <Card label="Total Staff" value={report.summary.totalStaff} />
            <Card label="Departments" value={report.summary.totalDepartments} />
            <Card label="Accounts" value={report.summary.totalAccounts} />
            <Card label="Profiles Done" value={report.summary.studentProfilesCompleted} />
            <Card label="Resumes" value={report.summary.resumesUploaded} />
            <Card label="Acad. Records" value={report.summary.studentsWithAcademicRecords} />
          </div>

          {/* B. Department table */}
          <div className="bg-white rounded-xl border border-blue-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100">
              <h2 className="font-semibold text-navy-950">Department-wise Performance</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-left text-xs text-slate-500 uppercase">
                  <tr><th className="px-4 py-3">Dept</th><th className="px-4 py-3">Students</th><th className="px-4 py-3">Staff</th><th className="px-4 py-3">Avg Score %</th><th className="px-4 py-3">Pass %</th><th className="px-4 py-3">Avg Att %</th><th className="px-4 py-3">Arrears</th><th className="px-4 py-3">Resume %</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(report.departments || []).map((d) => (
                    <tr key={d.code} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-medium text-slate-800">{d.code}<span className="text-xs text-slate-400 ml-1">{d.name}</span></td>
                      <td className="px-4 py-3">{d.students}</td>
                      <td className="px-4 py-3">{d.staff}</td>
                      <td className="px-4 py-3">{pct(d.avgScorePct)}</td>
                      <td className="px-4 py-3">{pct(d.passPct)}</td>
                      <td className="px-4 py-3">{pct(d.avgAttendancePct)}</td>
                      <td className="px-4 py-3">{d.activeArrears}</td>
                      <td className="px-4 py-3">{pct(d.resumePct)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            {/* C. Student performance */}
            <div className="bg-white rounded-xl border border-blue-100 shadow-sm p-6 space-y-4">
              <h2 className="font-semibold text-navy-950">Student Performance</h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <Card label="Avg Score %" value={pct(report.studentPerformance.averageScorePct)} small />
                <Card label="Pass %" value={pct(report.studentPerformance.passPct)} small />
                <Card label="Need Support" value={report.studentPerformance.supportCount} small />
                <Card label="Active Arrears" value={report.studentPerformance.activeArrears} small />
              </div>
              {report.studentPerformance.semesterTrend?.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold text-slate-500 uppercase mb-2">Semester-wise Average %</h3>
                  <div className="space-y-1.5">
                    {report.studentPerformance.semesterTrend.map((t) => (
                      <div key={t.semester} className="flex items-center gap-3 text-xs">
                        <span className="w-16 text-slate-500">Sem {t.semester}</span>
                        <div className="flex-1 h-4 bg-slate-100 rounded-full overflow-hidden">
                          <div className="h-full bg-navy-500 rounded-full" style={{ width: `${Math.min(t.avgPct, 100)}%` }} />
                        </div>
                        <span className="w-14 text-right font-medium">{t.avgPct}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {report.studentPerformance.studentsNeedingSupport?.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold text-slate-500 uppercase mb-2">Students Needing Academic Support</h3>
                  <div className="max-h-48 overflow-y-auto border border-slate-100 rounded-lg">
                    <table className="w-full text-xs">
                      <thead className="bg-slate-50 text-left text-slate-500 uppercase sticky top-0">
                        <tr><th className="px-3 py-2">Student</th><th className="px-3 py-2">Avg %</th><th className="px-3 py-2">Att %</th><th className="px-3 py-2">Arrears</th></tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {report.studentPerformance.studentsNeedingSupport.slice(0, 50).map((s, i) => (
                          <tr key={i}><td className="px-3 py-1.5">{s.name}</td><td className="px-3 py-1.5">{num(s.avgPct)}</td><td className="px-3 py-1.5">{num(s.attendancePct)}</td><td className="px-3 py-1.5">{s.activeArrears ? 'Yes' : '—'}</td></tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
              <p className="text-xs text-slate-400">{report.studentPerformance.formula}</p>
            </div>

            {/* D. Staff performance */}
            <div className="bg-white rounded-xl border border-blue-100 shadow-sm p-6 space-y-4">
              <h2 className="font-semibold text-navy-950">Staff Performance</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <Card label="Total Staff" value={report.staffPerformance.totalStaff} small />
                <Card label="Subject Assignments" value={report.staffPerformance.subjectAssignments} small />
                <Card label="Timetable Entries" value={report.staffPerformance.timetableEntries} small />
                <Card label="Attendance Marked" value={report.staffPerformance.attendanceMarked} small />
                <Card label="Marks Updated" value={(report.staffPerformance.internalMarksUpdated || 0) + (report.staffPerformance.semesterMarksUpdated || 0)} small />
                <Card label="Materials" value={report.staffPerformance.materialsUploaded} small />
                <Card label="Announcements" value={report.staffPerformance.announcementsPublished} small />
                <Card label="Substitutes" value={report.staffPerformance.substituteAssignments} small />
              </div>
              {report.staffPerformance.departmentCounts?.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold text-slate-500 uppercase mb-2">Staff by Department</h3>
                  <div className="flex flex-wrap gap-2">
                    {report.staffPerformance.departmentCounts.map((d) => (
                      <span key={d.code} className="text-xs bg-slate-100 text-slate-700 px-2.5 py-1 rounded-full">{d.code}: {d.staff}</span>
                    ))}
                  </div>
                </div>
              )}
              <p className="text-xs text-slate-400">{report.staffPerformance.note}</p>
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            {/* E. Trends */}
            <div className="bg-white rounded-xl border border-blue-100 shadow-sm p-6 space-y-4">
              <h2 className="font-semibold text-navy-950">Trends</h2>
              {report.trends.attendanceByStatus && (
                <div>
                  <h3 className="text-xs font-semibold text-slate-500 uppercase mb-2">Attendance by Status</h3>
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(report.trends.attendanceByStatus).map(([k, v]) => (
                      <span key={k} className="text-xs bg-blue-50 text-blue-700 px-2.5 py-1 rounded-full">{k}: {v}</span>
                    ))}
                  </div>
                </div>
              )}
              {report.trends.arrearsBySemester?.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold text-slate-500 uppercase mb-2">Active Arrears by Semester</h3>
                  <div className="flex flex-wrap gap-2">
                    {report.trends.arrearsBySemester.map((a) => (
                      <span key={a.semester} className="text-xs bg-red-50 text-red-700 px-2.5 py-1 rounded-full">Sem {a.semester}: {a.count}</span>
                    ))}
                  </div>
                </div>
              )}
              {report.trends.batchComparison?.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold text-slate-500 uppercase mb-2">Admission Batch Comparison (Avg %)</h3>
                  <div className="space-y-1.5">
                    {report.trends.batchComparison.map((b) => (
                      <div key={b.admissionYear} className="flex items-center gap-3 text-xs">
                        <span className="w-16 text-slate-500">{b.admissionYear}</span>
                        <div className="flex-1 h-4 bg-slate-100 rounded-full overflow-hidden">
                          <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${Math.min(b.avgPct, 100)}%` }} />
                        </div>
                        <span className="w-14 text-right font-medium">{b.avgPct}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* F. Readiness */}
            <div className="bg-white rounded-xl border border-blue-100 shadow-sm p-6 space-y-4">
              <h2 className="font-semibold text-navy-950">Placement & Student Readiness</h2>
              <div className="grid grid-cols-2 gap-3">
                <Card label="Resumes" value={`${num(report.readiness.resumePct)}%`} sub={`${report.readiness.resumesUploaded}/${report.readiness.totalStudents}`} small />
                <Card label="Skill Profiles" value={`${num(report.readiness.skillProfilePct)}%`} sub={`${report.readiness.skillProfiles}`} small />
                <Card label="Coding Profiles" value={`${num(report.readiness.codingProfilePct)}%`} sub={`${report.readiness.codingProfiles}`} small />
                <Card label="Certifications" value="—" sub="No records" small />
              </div>
              <p className="text-xs text-slate-400">{report.readiness.note} Placed students: {report.readiness.placedStudents}.</p>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

function Card({ label, value, sub, small }) {
  return (
    <div className="bg-white rounded-xl border border-blue-100 shadow-sm p-4">
      <div className={`font-bold text-navy-950 ${small ? 'text-lg' : 'text-2xl'}`}>{value ?? '—'}</div>
      <div className="text-xs text-slate-500 mt-1">{label}</div>
      {sub && <div className="text-xs text-slate-400">{sub}</div>}
    </div>
  )
}
