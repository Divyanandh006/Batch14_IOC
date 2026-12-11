import { useState } from 'react'
import api from '../../services/api.js'
import { useToast } from '../../components/Toast.jsx'
import Modal from '../../components/Modal.jsx'

const TABS_STUDENT = ['Overview', 'Academics', 'Attendance', 'Coding & Resume', 'Skills & Projects']
const TABS_STAFF = ['Overview', 'Profile', 'Teaching', 'Activity']

export default function UserProfileModal({ viewing, onClose }) {
  const [tab, setTab] = useState(0)
  const toast = useToast()
  if (!viewing) return null
  const isStudent = viewing.role === 'STUDENT'
  const tabs = isStudent ? TABS_STUDENT : viewing.role === 'STAFF' ? TABS_STAFF : ['Overview']
  const sp = viewing.studentProfile || {}
  const fp = viewing.staffProfile || {}

  const downloadResume = async () => {
    try {
      const res = await api.get(`/admin/users/${viewing.id}/resume`, { responseType: 'blob' })
      const url = URL.createObjectURL(res.data)
      const a = document.createElement('a')
      a.href = url; a.download = sp.resumeFileName || 'resume'; a.click()
      URL.revokeObjectURL(url)
    } catch { toast.error('Resume download failed') }
  }

  return (
    <Modal open onClose={onClose} title={`Profile — ${viewing.name || ''}`}
      footer={<button onClick={onClose} className="px-4 py-2 rounded-lg border border-slate-300 text-sm">Close</button>}>
      <div className="space-y-4">
        {/* Tabs */}
        <div className="flex gap-1 border-b border-slate-200 overflow-x-auto">
          {tabs.map((t, i) => (
            <button key={t} onClick={() => setTab(i)}
              className={`px-3 py-2 text-xs font-medium whitespace-nowrap border-b-2 -mb-px ${
                tab === i ? 'border-navy-600 text-navy-700' : 'border-transparent text-slate-500 hover:text-slate-700'}`}>
              {t}
            </button>
          ))}
        </div>

        {/* OVERVIEW */}
        {tab === 0 && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-x-6 gap-y-2">
              <Field label="Full Name" value={viewing.name} />
              <Field label="Email / Login ID" value={viewing.email} mono />
              <Field label="Role" value={viewing.role} />
              <Field label="Department" value={viewing.departmentName ? `${viewing.departmentName} (${viewing.departmentCode})` : null} />
              <Field label="Admission Year" value={viewing.admissionYear} />
              <Field label="Account Status" value={viewing.accountStatus} />
              <Field label="Created" value={viewing.createdAt ? new Date(viewing.createdAt).toLocaleDateString() : null} />
              {isStudent && <>
                <Field label="Register Number" value={sp.registerNumber} />
                <Field label="Phone" value={sp.phone} />
                <Field label="Date of Birth" value={sp.dateOfBirth} />
                <Field label="Current Semester" value={sp.currentSemester} />
                <Field label="Address" value={sp.address} wide />
              </>}
              {!isStudent && <>
                <Field label="Staff ID" value={fp.staffId} />
                <Field label="Designation" value={fp.designation} />
                <Field label="Phone" value={fp.phone} />
                <Field label="Qualification" value={fp.qualification} />
                <Field label="Experience (yrs)" value={fp.experienceYears} />
              </>}
            </div>
            {viewing.profileCompletion && (
              <div className="bg-slate-50 rounded-lg p-4">
                <div className="flex justify-between text-sm mb-1">
                  <span className="font-medium text-slate-700">Profile Completion</span>
                  <span className="font-semibold text-navy-700">{viewing.profileCompletion.percentage}%</span>
                </div>
                <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${viewing.profileCompletion.percentage}%` }} />
                </div>
                {viewing.profileCompletion.missing?.length > 0 && (
                  <p className="text-xs text-slate-500 mt-2">Missing: {viewing.profileCompletion.missing.join(', ')}</p>
                )}
              </div>
            )}
          </div>
        )}

        {/* STUDENT: ACADEMICS */}
        {isStudent && tab === 1 && <AcademicsSection academic={viewing.academic} />}

        {/* STUDENT: ATTENDANCE */}
        {isStudent && tab === 2 && <AttendanceSection att={viewing.attendanceSummary} />}

        {/* STUDENT: CODING & RESUME */}
        {isStudent && tab === 3 && (
          <div className="space-y-4 text-sm">
            <Section title="Resume">
              {sp.resumeFileName ? (
                <div className="flex items-center gap-3">
                  <span className="text-slate-700">📄 {sp.resumeFileName}</span>
                  <span className="text-xs text-slate-400">{sp.resumeUploadedAt ? new Date(sp.resumeUploadedAt).toLocaleDateString() : ''}</span>
                  <button onClick={downloadResume} className="text-xs text-navy-600 hover:underline font-medium">View / Download</button>
                </div>
              ) : <p className="text-slate-400 text-xs">No resume uploaded.</p>}
            </Section>
            <Section title="Coding Profiles">
              {sp.leetcodeUsername || sp.skillrackUsername ? (
                <div className="grid grid-cols-2 gap-x-6 gap-y-2">
                  <Field label="LeetCode Username" value={sp.leetcodeUsername} />
                  <Field label="LeetCode URL" value={sp.leetcodeUrl} mono />
                  <Field label="Problems Solved" value={sp.leetcodeSolved} />
                  <Field label="Rank" value={sp.leetcodeRank} />
                  <Field label="SkillRack Username" value={sp.skillrackUsername} />
                  <Field label="SkillRack Stats" value={sp.skillrackStats} />
                </div>
              ) : <p className="text-slate-400 text-xs">No coding profiles added. Easy/Medium/Hard breakdown and contest rating are not tracked — data unavailable.</p>}
            </Section>
          </div>
        )}

        {/* STUDENT: SKILLS & PROJECTS */}
        {isStudent && tab === 4 && (
          <div className="space-y-4 text-sm">
            <Section title="Technical Skills">
              {viewing.skills?.length ? (
                <div className="flex flex-wrap gap-1.5">{viewing.skills.map((s) => <span key={s} className="text-xs bg-navy-50 text-navy-700 px-2 py-1 rounded-full">{s}</span>)}</div>
              ) : <p className="text-slate-400 text-xs">No skills added.</p>}
            </Section>
            <Section title="Domains">
              <div className="flex flex-wrap gap-1.5">
                {[sp.primaryDomain, sp.secondaryDomain, sp.thirdDomain].filter(Boolean).map((d) => (
                  <span key={d} className="text-xs bg-emerald-50 text-emerald-700 px-2 py-1 rounded-full">{d}</span>
                ))}
                {!sp.primaryDomain && <p className="text-slate-400 text-xs">No domains set.</p>}
              </div>
            </Section>
            <Section title="Hackathons & Achievements">
              {viewing.hackathons?.length ? (
                <ul className="space-y-1">{viewing.hackathons.map((h, i) => (
                  <li key={i} className="text-xs text-slate-600">🏆 {h.name} ({h.year}) — {h.achievementType}</li>
                ))}</ul>
              ) : <p className="text-slate-400 text-xs">No hackathon records.</p>}
            </Section>
          </div>
        )}

        {/* STAFF: PROFILE */}
        {!isStudent && tab === 1 && (
          <div className="text-sm">
            <div className="grid grid-cols-2 gap-x-6 gap-y-2">
              <Field label="Full Name" value={viewing.name} />
              <Field label="Staff ID" value={fp.staffId} />
              <Field label="Designation" value={fp.designation} />
              <Field label="Qualification" value={fp.qualification} />
              <Field label="Experience (yrs)" value={fp.experienceYears} />
              <Field label="Phone" value={fp.phone} />
              <Field label="Department" value={viewing.departmentName} />
              <Field label="Employment Status" value={viewing.accountStatus} />
            </div>
            <p className="text-xs text-slate-400 mt-3">Joining date, specialization and research publications are not tracked in the system yet — data unavailable.</p>
          </div>
        )}

        {/* STAFF: TEACHING */}
        {!isStudent && tab === 2 && (
          <div className="space-y-4 text-sm">
            <Section title="Subject Assignments">
              {viewing.teaching?.subjectAssignments?.length ? (
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-left text-slate-500 uppercase">
                    <tr><th className="px-3 py-2">Code</th><th className="px-3 py-2">Subject</th><th className="px-3 py-2">Sem</th><th className="px-3 py-2">Section</th></tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {viewing.teaching.subjectAssignments.map((a, i) => (
                      <tr key={i}><td className="px-3 py-2 font-mono">{a.subjectCode}</td><td className="px-3 py-2">{a.subjectName}</td><td className="px-3 py-2">{a.semester}</td><td className="px-3 py-2">{a.section || '—'}</td></tr>
                    ))}
                  </tbody>
                </table>
              ) : <p className="text-slate-400 text-xs">No subject assignments.</p>}
            </Section>
            <div className="grid grid-cols-3 gap-3">
              <Stat label="Timetable Entries" value={viewing.teaching?.timetableEntries} />
              <Stat label="Substitute Assignments" value={viewing.teaching?.substituteEntries} />
              <Stat label="Subjects Assigned" value={viewing.teaching?.subjectAssignments?.length} />
            </div>
          </div>
        )}

        {/* STAFF: ACTIVITY */}
        {!isStudent && tab === 3 && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <Stat label="Attendance Records Marked" value={viewing.activity?.attendanceMarked} />
              <Stat label="Internal Marks Updated" value={viewing.activity?.internalMarksUpdated} />
              <Stat label="Semester Marks Updated" value={viewing.activity?.semesterMarksUpdated} />
              <Stat label="Study Materials Uploaded" value={viewing.activity?.materialsUploaded} />
              <Stat label="Announcements Published" value={viewing.activity?.announcementsPublished} />
            </div>
            <p className="text-xs text-slate-400">{viewing.activity?.note}</p>
          </div>
        )}
      </div>
    </Modal>
  )
}

function Field({ label, value, mono, wide }) {
  if (value === null || value === undefined || value === '') return null
  return (
    <div className={wide ? 'col-span-2' : ''}>
      <div className="text-xs text-slate-400">{label}</div>
      <div className={`font-medium text-slate-800 break-words ${mono ? 'font-mono text-xs' : ''}`}>{String(value)}</div>
    </div>
  )
}

function Section({ title, children }) {
  return (
    <div>
      <h3 className="font-semibold text-navy-950 mb-2">{title}</h3>
      <div className="bg-slate-50 rounded-lg p-4">{children}</div>
    </div>
  )
}

function Stat({ label, value }) {
  return (
    <div className="bg-slate-50 rounded-lg p-3 text-center">
      <div className="text-xl font-bold text-navy-800">{value ?? '—'}</div>
      <div className="text-xs text-slate-500 mt-1">{label}</div>
    </div>
  )
}

function AcademicsSection({ academic }) {
  if (!academic) return <p className="text-sm text-slate-400">No academic data.</p>
  const s = academic.summary || {}
  return (
    <div className="space-y-4 text-sm">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Stat label="Avg Score %" value={s.averagePercentage} />
        <Stat label="Pass Rate %" value={s.passedSubjects != null && s.semesterExams ? Math.round(s.passedSubjects * 100 / s.semesterExams) : null} />
        <Stat label="Active Arrears" value={s.activeArrears} />
        <Stat label="Total Entries" value={s.totalEntries} />
      </div>
      <p className="text-xs text-slate-400">Formula: Pass = percentage ≥ 40% per semester exam. {s.formula}</p>

      {academic.semesterSummary?.length > 0 && (
        <Section title="Semester-wise Average">
          <div className="flex flex-wrap gap-2">
            {academic.semesterSummary.map((x) => (
              <span key={x.semester} className="text-xs bg-navy-50 text-navy-700 px-2.5 py-1 rounded-full">
                Sem {x.semester}: {x.averagePercentage}% ({x.entries} entries)
              </span>
            ))}
          </div>
        </Section>
      )}

      <Section title="Marks Entries">
        {academic.entries?.length ? (
          <div className="max-h-64 overflow-y-auto">
            <table className="w-full text-xs">
              <thead className="bg-white text-left text-slate-500 uppercase sticky top-0">
                <tr><th className="px-2 py-2">Sem</th><th className="px-2 py-2">Subject</th><th className="px-2 py-2">Type</th><th className="px-2 py-2">Assessment</th><th className="px-2 py-2">Marks</th><th className="px-2 py-2">Max</th><th className="px-2 py-2">%</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {academic.entries.map((e, i) => (
                  <tr key={i}>
                    <td className="px-2 py-1.5">{e.semester}</td>
                    <td className="px-2 py-1.5">{e.subjectCode}</td>
                    <td className="px-2 py-1.5">{e.type === 'INTERNAL' ? 'Internal' : 'Semester'}</td>
                    <td className="px-2 py-1.5">{e.assessment}</td>
                    <td className="px-2 py-1.5">{e.marks}</td>
                    <td className="px-2 py-1.5">{e.maxMarks}</td>
                    <td className="px-2 py-1.5 font-medium">{e.percentage != null ? e.percentage + '%' : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="text-slate-400 text-xs">No marks recorded.</p>}
      </Section>

      <Section title="Arrears / Backlogs">
        {academic.arrears?.length ? (
          <ul className="space-y-1">
            {academic.arrears.map((a, i) => (
              <li key={i} className="text-xs flex justify-between">
                <span>{a.subjectCode} — {a.subjectName} (Sem {a.semester})</span>
                <span className={a.status === 'ACTIVE' ? 'text-red-600 font-medium' : 'text-emerald-600'}>{a.status}</span>
              </li>
            ))}
          </ul>
        ) : <p className="text-slate-400 text-xs">No arrears recorded.</p>}
      </Section>
    </div>
  )
}

function AttendanceSection({ att }) {
  if (!att) return <p className="text-sm text-slate-400">No attendance data.</p>
  return (
    <div className="space-y-4 text-sm">
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
        <Stat label="Overall %" value={att.percentage} />
        <Stat label="Present" value={att.present} />
        <Stat label="Absent" value={att.absent} />
        <Stat label="On Duty" value={att.onDuty} />
        <Stat label="Leave" value={att.leave} />
        <Stat label="Total" value={att.total} />
      </div>
      {att.belowThreshold && (
        <p className="text-xs bg-amber-50 text-amber-800 border border-amber-200 rounded-lg px-3 py-2">
          ⚠ Attendance {att.percentage}% is below the {att.threshold}% threshold.
        </p>
      )}
      {att.bySubject?.length > 0 && (
        <Section title="Subject-wise Attendance">
          <table className="w-full text-xs">
            <thead className="bg-white text-left text-slate-500 uppercase">
              <tr><th className="px-2 py-2">Subject</th><th className="px-2 py-2">Total</th><th className="px-2 py-2">Present</th><th className="px-2 py-2">%</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {att.bySubject.map((s, i) => (
                <tr key={i}><td className="px-2 py-1.5">{s.subjectCode}</td><td className="px-2 py-1.5">{s.total}</td><td className="px-2 py-1.5">{s.present}</td><td className="px-2 py-1.5 font-medium">{s.percentage}%</td></tr>
              ))}
            </tbody>
          </table>
        </Section>
      )}
      <Section title="Recent Records">
        {att.recent?.length ? (
          <div className="max-h-48 overflow-y-auto">
            <table className="w-full text-xs">
              <thead className="bg-white text-left text-slate-500 uppercase sticky top-0">
                <tr><th className="px-2 py-2">Date</th><th className="px-2 py-2">Subject</th><th className="px-2 py-2">Period</th><th className="px-2 py-2">Status</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {att.recent.map((r, i) => (
                  <tr key={i}><td className="px-2 py-1.5">{r.date}</td><td className="px-2 py-1.5">{r.subjectCode}</td><td className="px-2 py-1.5">{r.period}</td><td className="px-2 py-1.5">{r.status}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="text-slate-400 text-xs">No records.</p>}
      </Section>
    </div>
  )
}
