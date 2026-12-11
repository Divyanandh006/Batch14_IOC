import { useEffect, useState } from 'react'
import api from '../../services/api.js'
import { useToast } from '../../components/Toast.jsx'
import Modal from '../../components/Modal.jsx'

const DOMAINS = [
  'Artificial Intelligence & Machine Learning', 'Cloud Computing', 'DevOps',
  'Full Stack Development', 'Data Science', 'Data Analytics', 'Cybersecurity',
  'Java Development', 'Python Development', 'Embedded Systems', 'Other',
]

export default function Profile() {
  const [p, setP] = useState(null)
  const [form, setForm] = useState({})
  const [skills, setSkills] = useState([])
  const [newSkill, setNewSkill] = useState('')
  const [hackathons, setHackathons] = useState([])
  const [hackModal, setHackModal] = useState(false)
  const [hackForm, setHackForm] = useState({ name: '', year: new Date().getFullYear(), projectTitle: '', achievementType: 'PARTICIPANT' })
  const [saving, setSaving] = useState(false)
  const toast = useToast()

  const load = () => {
    api.get('/student/profile').then((r) => {
      setP(r.data)
      setSkills(r.data.skills || [])
      setHackathons(r.data.hackathons || [])
      setForm({
        name: r.data.name, phone: r.data.phone || '', currentSemester: r.data.currentSemester || '',
        primaryDomain: r.data.primaryDomain || '', secondaryDomain: r.data.secondaryDomain || '',
        thirdDomain: r.data.thirdDomain || '',
        leetcodeUsername: r.data.coding?.leetcodeUsername || '', leetcodeUrl: r.data.coding?.leetcodeUrl || '',
        leetcodeRank: r.data.coding?.leetcodeRank || '', leetcodeSolved: r.data.coding?.leetcodeSolved || '',
        skillrackUsername: r.data.coding?.skillrackUsername || '', skillrackUrl: r.data.coding?.skillrackUrl || '',
        skillrackStats: r.data.coding?.skillrackStats || '',
      })
    }).catch(() => toast.error('Failed to load profile'))
  }
  useEffect(load, [])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const save = async () => {
    setSaving(true)
    try {
      await api.put('/student/profile', { ...form, skills })
      toast.success('Profile saved')
      load()
    } catch (e) {
      toast.error(e.response?.data?.message || 'Save failed')
    } finally { setSaving(false) }
  }

  const addSkill = () => {
    const s = newSkill.trim()
    if (s && !skills.includes(s)) setSkills([...skills, s])
    setNewSkill('')
  }

  const uploadResume = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    const fd = new FormData(); fd.append('file', file)
    try {
      await api.post('/student/profile/resume', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      toast.success('Resume uploaded')
      load()
    } catch (err) { toast.error(err.response?.data?.message || 'Resume upload failed') }
  }

  const deleteResume = async () => {
    try { await api.delete('/student/profile/resume'); toast.success('Resume removed'); load() }
    catch { toast.error('Delete failed') }
  }

  const downloadResume = async () => {
    try {
      const res = await api.get('/student/profile/resume/download', { responseType: 'blob' })
      const url = URL.createObjectURL(res.data); const a = document.createElement('a')
      a.href = url; a.download = p?.resumeFileName || 'resume.pdf'; a.click(); URL.revokeObjectURL(url)
    } catch { toast.error('Download failed') }
  }

  const addHackathon = async () => {
    try {
      await api.post('/student/profile/hackathons', hackForm)
      toast.success('Hackathon added'); setHackModal(false); load()
    } catch (e) { toast.error(e.response?.data?.message || 'Failed') }
  }

  const deleteHackathon = async (id) => {
    try { await api.delete(`/student/profile/hackathons/${id}`); load() }
    catch { toast.error('Delete failed') }
  }

  if (!p) return <div className="text-slate-500">Loading…</div>

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-navy-950">My Profile</h1>
          <p className="text-sm text-slate-500">{p.departmentName} · {p.email}</p>
        </div>
        <button onClick={save} disabled={saving}
          className="px-5 py-2.5 rounded-lg bg-navy-600 text-white text-sm font-semibold hover:bg-navy-700 disabled:opacity-50">
          {saving ? 'Saving…' : 'Save Changes'}
        </button>
      </div>

      {/* Personal */}
      <Section title="Personal Information">
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Full Name"><input value={form.name || ''} onChange={(e) => set('name', e.target.value)} className={inp} /></Field>
          <Field label="Email"><input value={p.email} disabled className={`${inp} bg-slate-50`} /></Field>
          <Field label="Department"><input value={p.departmentName || ''} disabled className={`${inp} bg-slate-50`} /></Field>
          <Field label="Admission Year"><input value={p.admissionYear || ''} disabled className={`${inp} bg-slate-50`} /></Field>
          <Field label="Current Semester">
            <input type="number" min="1" max="12" value={form.currentSemester} onChange={(e) => set('currentSemester', e.target.value ? Number(e.target.value) : '')} className={inp} />
          </Field>
          <Field label="Phone"><input value={form.phone || ''} onChange={(e) => set('phone', e.target.value)} className={inp} placeholder="+91 …" /></Field>
        </div>
      </Section>

      {/* Career domains */}
      <Section title="Career Domains">
        <div className="grid sm:grid-cols-3 gap-4">
          <Field label="Primary Domain"><DomainSelect value={form.primaryDomain} onChange={(v) => set('primaryDomain', v)} /></Field>
          <Field label="Secondary Domain"><DomainSelect value={form.secondaryDomain} onChange={(v) => set('secondaryDomain', v)} /></Field>
          <Field label="Third Domain"><DomainSelect value={form.thirdDomain} onChange={(v) => set('thirdDomain', v)} /></Field>
        </div>
      </Section>

      {/* Skills */}
      <Section title="Technical Skills">
        <div className="flex flex-wrap gap-2 mb-3">
          {skills.map((s) => (
            <span key={s} className="inline-flex items-center gap-1 bg-navy-50 text-navy-800 text-sm px-3 py-1 rounded-full">
              {s}
              <button onClick={() => setSkills(skills.filter((x) => x !== s))} className="text-navy-400 hover:text-red-500">×</button>
            </span>
          ))}
          {skills.length === 0 && <span className="text-sm text-slate-400">No skills added</span>}
        </div>
        <div className="flex gap-2">
          <input value={newSkill} onChange={(e) => setNewSkill(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addSkill())}
            placeholder="Add a skill (e.g. Java, React, SQL)" className={`${inp} flex-1`} />
          <button onClick={addSkill} className="px-4 py-2 rounded-lg border border-navy-300 text-navy-700 text-sm font-medium hover:bg-navy-50">Add</button>
        </div>
      </Section>

      {/* Coding profiles */}
      <Section title="Coding Profiles">
        <p className="text-xs text-slate-400 mb-4">Self-reported unless verified by staff.</p>
        <div className="grid sm:grid-cols-2 gap-6">
          <div className="space-y-3">
            <div className="font-medium text-sm text-navy-900">LeetCode</div>
            <Field label="Username"><input value={form.leetcodeUsername} onChange={(e) => set('leetcodeUsername', e.target.value)} className={inp} /></Field>
            <Field label="Profile URL"><input value={form.leetcodeUrl} onChange={(e) => set('leetcodeUrl', e.target.value)} className={inp} placeholder="https://leetcode.com/u/…" /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Rank"><input value={form.leetcodeRank} onChange={(e) => set('leetcodeRank', e.target.value)} className={inp} placeholder="e.g. 1250" /></Field>
              <Field label="Problems Solved"><input type="number" value={form.leetcodeSolved} onChange={(e) => set('leetcodeSolved', e.target.value ? Number(e.target.value) : '')} className={inp} /></Field>
            </div>
          </div>
          <div className="space-y-3">
            <div className="font-medium text-sm text-navy-900">SkillRack</div>
            <Field label="Username"><input value={form.skillrackUsername} onChange={(e) => set('skillrackUsername', e.target.value)} className={inp} /></Field>
            <Field label="Profile URL"><input value={form.skillrackUrl} onChange={(e) => set('skillrackUrl', e.target.value)} className={inp} placeholder="https://www.skillrack.com/profile/…" /></Field>
            <Field label="Stats (optional)"><input value={form.skillrackStats} onChange={(e) => set('skillrackStats', e.target.value)} className={inp} placeholder="e.g. 300+ problems" /></Field>
          </div>
        </div>
      </Section>

      {/* Resume */}
      <Section title="Resume">
        {p.resumeAvailable ? (
          <div className="flex items-center gap-4">
            <span className="text-sm text-slate-700">📄 {p.resumeFileName}</span>
            <button onClick={downloadResume} className="text-xs text-navy-600 hover:underline font-medium">View</button>
            <label className="text-xs text-navy-600 hover:underline font-medium cursor-pointer">
              Replace<input type="file" accept=".pdf,.doc,.docx" className="hidden" onChange={uploadResume} /></label>
            <button onClick={deleteResume} className="text-xs text-red-600 hover:underline font-medium">Delete</button>
          </div>
        ) : (
          <label className="inline-block px-4 py-2.5 rounded-lg border-2 border-dashed border-navy-300 text-navy-700 text-sm font-medium hover:bg-navy-50 cursor-pointer">
            ⬆ Upload Resume (PDF / DOC / DOCX, max 10 MB)
            <input type="file" accept=".pdf,.doc,.docx" className="hidden" onChange={uploadResume} />
          </label>
        )}
      </Section>

      {/* Hackathons */}
      <Section title="Hackathon Achievements">
        <div className="space-y-3">
          {hackathons.map((h) => (
            <div key={h.id} className="flex items-center justify-between border border-slate-200 rounded-lg px-4 py-3">
              <div>
                <div className="font-medium text-sm text-slate-800">{h.name} ({h.year})</div>
                {h.projectTitle && <div className="text-xs text-slate-500">{h.projectTitle}</div>}
                <div className="text-xs text-slate-400">{h.achievementType}{h.hasCertificate ? ' · certificate uploaded' : ''}</div>
              </div>
              <button onClick={() => deleteHackathon(h.id)} className="text-xs text-red-600 hover:underline">Remove</button>
            </div>
          ))}
          <button onClick={() => setHackModal(true)} className="px-4 py-2 rounded-lg border border-navy-300 text-navy-700 text-sm font-medium hover:bg-navy-50">
            + Add Hackathon
          </button>
        </div>
      </Section>

      <Modal open={hackModal} title="Add Hackathon" onClose={() => setHackModal(false)}
        footer={<>
          <button onClick={() => setHackModal(false)} className="px-4 py-2 rounded-lg border border-slate-300 text-sm">Cancel</button>
          <button onClick={addHackathon} className="px-4 py-2 rounded-lg bg-navy-600 text-white text-sm font-medium hover:bg-navy-700">Add</button>
        </>}>
        <div className="space-y-4">
          <Field label="Hackathon Name"><input value={hackForm.name} onChange={(e) => setHackForm({ ...hackForm, name: e.target.value })} className={inp} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Year"><input type="number" value={hackForm.year} onChange={(e) => setHackForm({ ...hackForm, year: Number(e.target.value) })} className={inp} /></Field>
            <Field label="Achievement">
              <select value={hackForm.achievementType} onChange={(e) => setHackForm({ ...hackForm, achievementType: e.target.value })} className={inp}>
                <option>WINNER</option><option>RUNNER_UP</option><option>PARTICIPANT</option><option>OTHER</option>
              </select>
            </Field>
          </div>
          <Field label="Project Title"><input value={hackForm.projectTitle} onChange={(e) => setHackForm({ ...hackForm, projectTitle: e.target.value })} className={inp} /></Field>
        </div>
      </Modal>
    </div>
  )
}

const inp = 'w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:border-navy-500 focus:ring-2 focus:ring-navy-200 outline-none'

function Section({ title, children }) {
  return (
    <div className="bg-white rounded-xl border border-blue-100 shadow-sm p-6">
      <h2 className="font-semibold text-navy-950 mb-4">{title}</h2>
      {children}
    </div>
  )
}
function Field({ label, children }) {
  return (
    <div>
      <label className="block text-xs font-medium text-slate-500 mb-1">{label}</label>
      {children}
    </div>
  )
}
function DomainSelect({ value, onChange }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className={inp}>
      <option value="">Select…</option>
      {DOMAINS.map((d) => <option key={d}>{d}</option>)}
    </select>
  )
}
