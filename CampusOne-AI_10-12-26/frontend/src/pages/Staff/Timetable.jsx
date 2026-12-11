import { useEffect, useMemo, useState } from 'react'
import api from '../../services/api.js'
import { useToast } from '../../components/Toast.jsx'
import Modal from '../../components/Modal.jsx'

const DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']
const DAY_LABEL = { MON: 'Monday', TUE: 'Tuesday', WED: 'Wednesday', THU: 'Thursday', FRI: 'Friday', SAT: 'Saturday', SUN: 'Sunday' }
const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8]
const PERIODS = [1, 2, 3, 4, 5, 6, 7, 8]

const emptyForm = {
  dayOfWeek: 'MON', period: 1, startTime: '09:00', endTime: '10:00',
  subjectId: '', facultyId: '', substituteFacultyId: '', classroom: '', section: 'A',
}

export default function StaffTimetable() {
  const [entries, setEntries] = useState([])
  const [semester, setSemester] = useState('')
  const [section, setSection] = useState('')
  const [subjects, setSubjects] = useState([])
  const [faculty, setFaculty] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [editing, setEditing] = useState(null) // entry being edited
  const [modalOpen, setModalOpen] = useState(false)
  const [confirmAll, setConfirmAll] = useState(false)
  const [ocrRows, setOcrRows] = useState(null)
  const [ocrWarning, setOcrWarning] = useState('')
  const [ocrBusy, setOcrBusy] = useState(false)
  const [savingBulk, setSavingBulk] = useState(false)
  const toast = useToast()

  const load = () => {
    const params = {}
    if (semester) params.semester = semester
    api.get('/staff/timetable', { params })
      .then((r) => setEntries(r.data)).catch(() => {})
  }

  useEffect(() => {
    load()
    api.get('/staff/subjects/all').then((r) => setSubjects(r.data)).catch(() => {})
    api.get('/staff/faculty').then((r) => setFaculty(r.data)).catch(() => {})
  }, []) // eslint-disable-line

  const filtered = useMemo(() => entries.filter((e) =>
    (!semester || e.semester === Number(semester)) &&
    (!section || (e.section || 'A') === section)),
    [entries, semester, section])

  const byDay = DAYS.map((day) => ({
    day,
    list: filtered.filter((e) => e.dayOfWeek === day).sort((a, b) =>
      (a.startTime || '').localeCompare(b.startTime || '')),
  }))

  const openAdd = () => { setEditing(null); setForm({ ...emptyForm, semester: semester || undefined }); setModalOpen(true) }
  const openEdit = (e) => {
    setEditing(e)
    setForm({
      dayOfWeek: e.dayOfWeek, period: e.period || '', startTime: (e.startTime || '').slice(0, 5),
      endTime: (e.endTime || '').slice(0, 5), subjectId: e.subjectId, facultyId: e.facultyId || '',
      substituteFacultyId: e.substituteFacultyId || '', classroom: e.classroom || '',
      section: e.section || 'A', semester: e.semester,
    })
    setModalOpen(true)
  }

  const saveEntry = async () => {
    try {
      const payload = {
        departmentId: undefined, // staff endpoint forces own department
        semester: Number(form.semester || semester || 1),
        section: form.section || null,
        dayOfWeek: form.dayOfWeek,
        period: form.period ? Number(form.period) : null,
        startTime: form.startTime, endTime: form.endTime,
        subjectId: Number(form.subjectId),
        facultyId: form.facultyId ? Number(form.facultyId) : null,
        substituteFacultyId: form.substituteFacultyId ? Number(form.substituteFacultyId) : null,
        classroom: form.classroom || null,
      }
      if (editing) {
        await api.put(`/staff/timetable/${editing.id}`, payload)
        toast.success('Timetable entry updated')
      } else {
        await api.post('/staff/timetable', payload)
        toast.success('Timetable entry added')
      }
      setModalOpen(false)
      load()
    } catch (e) {
      toast.error(e.response?.data?.message || 'Save failed')
    }
  }

  const deleteEntry = async (e) => {
    if (!window.confirm(`Delete ${e.subjectCode} on ${DAY_LABEL[e.dayOfWeek] || e.dayOfWeek} ${e.startTime}?`)) return
    try {
      await api.delete(`/staff/timetable/${e.id}`)
      toast.success('Entry deleted')
      load()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed')
    }
  }

  const deleteAll = async () => {
    try {
      await api.delete('/staff/timetable', { params: { semester: Number(semester || 0) || undefined, section: section || undefined } })
      toast.success('Timetable cleared')
      setConfirmAll(false)
      load()
    } catch (e) {
      toast.error(e.response?.data?.message || 'Delete failed')
    }
  }

  // ---------- OCR ----------
  const uploadOcr = async (file) => {
    if (!file) return
    setOcrBusy(true)
    setOcrRows(null)
    try {
      const me = await api.get('/auth/me')
      const formData = new FormData()
      formData.append('file', file)
      formData.append('departmentId', me.data.departmentId)
      const { data } = await api.post('/staff/timetable/ocr', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      setOcrWarning(data.warning || '')
      setOcrRows((data.rows || []).map((r) => ({ ...r, _selected: true })))
      if (!data.rows?.length) toast.error('No timetable rows extracted')
    } catch (e) {
      toast.error(e.response?.data?.message || 'OCR failed')
    } finally { setOcrBusy(false) }
  }

  const updateOcrRow = (i, patch) => {
    setOcrRows(ocrRows.map((r, idx) => idx === i ? { ...r, ...patch } : r))
  }

  const saveOcrRows = async () => {
    const selected = ocrRows.filter((r) => r._selected)
    if (!selected.length) return
    setSavingBulk(true)
    try {
      const entries = selected.map((r) => ({
        semester: Number(r.semester || semester || 1),
        section: r.section || section || null,
        dayOfWeek: r.dayOfWeek,
        period: r.period || null,
        startTime: r.startTime, endTime: r.endTime,
        subjectId: Number(r.subjectId),
        facultyId: r.facultyId || null,
        substituteFacultyId: r.substituteFacultyId || null,
        classroom: r.classroom || null,
      }))
      const { data } = await api.post('/staff/timetable/bulk', entries)
      const ok = data.filter((x) => x.success).length
      const bad = data.filter((x) => !x.success)
      if (bad.length) toast.error(`${ok} saved, ${bad.length} failed: ${bad[0].error}`)
      else toast.success(`${ok} timetable entries saved`)
      setOcrRows(null)
      load()
    } catch (e) {
      toast.error(e.response?.data?.message || 'Bulk save failed')
    } finally { setSavingBulk(false) }
  }

  const facultyName = (id) => faculty.find((f) => f.id === id)?.name || ''
  const subjectName = (id) => { const s = subjects.find((x) => x.id === id); return s ? `${s.code}` : '' }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy-950">Timetable Management</h1>
          <p className="text-sm text-slate-500">Weekly schedule for your department — manual entry or image upload</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select value={semester} onChange={(e) => setSemester(e.target.value)} className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white">
            <option value="">All semesters</option>
            {SEMESTERS.map((s) => <option key={s} value={s}>Sem {s}</option>)}
          </select>
          <input value={section} onChange={(e) => setSection(e.target.value.toUpperCase())} placeholder="Section"
            className="px-3 py-2 rounded-lg border border-slate-300 text-sm w-24" />
          <label className="px-4 py-2 rounded-lg border border-navy-300 text-navy-700 text-sm font-medium hover:bg-navy-50 cursor-pointer">
            {ocrBusy ? 'Extracting…' : 'Upload Timetable Image'}
            <input type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/bmp,.pdf" className="hidden"
              onChange={(e) => { uploadOcr(e.target.files[0]); e.target.value = '' }} />
          </label>
          <button onClick={() => setConfirmAll(true)}
            className="px-4 py-2 rounded-lg border border-red-300 text-red-600 text-sm font-medium hover:bg-red-50">
            Clear Timetable
          </button>
          <button onClick={openAdd}
            className="px-4 py-2 rounded-lg bg-navy-600 text-white text-sm font-semibold hover:bg-navy-700">
            + Add Entry
          </button>
        </div>
      </div>

      {/* Week grid */}
      <div className="grid grid-cols-7 gap-2">
        {byDay.map(({ day, list }) => (
          <div key={day} className="bg-white rounded-xl border border-blue-100 p-3 min-h-56">
            <div className="text-xs font-bold text-navy-700 mb-2 text-center">{day}</div>
            <div className="space-y-2">
              {list.map((e) => (
                <div key={e.id} className="bg-navy-50 rounded-lg p-2 text-xs group">
                  <div className="flex justify-between items-start">
                    <span className="font-semibold text-navy-900">
                      {e.period ? `P${e.period} · ` : ''}{(e.startTime || '').slice(0, 5)}–{(e.endTime || '').slice(0, 5)}
                    </span>
                    <span className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => openEdit(e)} className="text-navy-600 hover:underline">Edit</button>
                      <button onClick={() => deleteEntry(e)} className="text-red-600 hover:underline">Del</button>
                    </span>
                  </div>
                  <div className="text-navy-700 font-medium">{e.subjectCode} — {e.subjectName}</div>
                  {e.facultyName && <div className="text-slate-500">👤 {e.facultyName}</div>}
                  {e.substituteFacultyName && (
                    <div className="text-amber-700 font-medium">⇄ Sub: {e.substituteFacultyName}</div>
                  )}
                  {e.classroom && <div className="text-slate-400">{e.classroom}</div>}
                </div>
              ))}
              {list.length === 0 && <div className="text-xs text-slate-300 text-center py-6">—</div>}
            </div>
          </div>
        ))}
      </div>

      {/* OCR preview */}
      {ocrRows && (
        <div className="bg-white rounded-xl border border-blue-100 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h2 className="font-semibold text-navy-950">OCR Preview — review before saving</h2>
            {ocrWarning && <p className="text-xs text-amber-600 mt-1">{ocrWarning}</p>}
          </div>
          <div className="max-h-[28rem] overflow-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs text-slate-500 uppercase sticky top-0">
                <tr>
                  <th className="px-3 py-2"></th><th className="px-3 py-2">Day</th><th className="px-3 py-2">Period</th>
                  <th className="px-3 py-2">Time</th><th className="px-3 py-2">Subject</th><th className="px-3 py-2">Faculty</th>
                  <th className="px-3 py-2">Substitute</th><th className="px-3 py-2">Room</th><th className="px-3 py-2">Issues</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ocrRows.map((r, i) => (
                  <tr key={i} className={!r.subjectId || !r.dayOfWeek || !r.startTime ? 'bg-amber-50/50' : ''}>
                    <td className="px-3 py-2"><input type="checkbox" checked={r._selected} onChange={(e) => updateOcrRow(i, { _selected: e.target.checked })} /></td>
                    <td className="px-3 py-2">
                      <select value={r.dayOfWeek || ''} onChange={(e) => updateOcrRow(i, { dayOfWeek: e.target.value })} className="border border-slate-300 rounded px-1 py-1 text-xs">
                        <option value="">—</option>{DAYS.map((d) => <option key={d} value={d}>{d}</option>)}
                      </select>
                    </td>
                    <td className="px-3 py-2">
                      <select value={r.period || ''} onChange={(e) => updateOcrRow(i, { period: e.target.value ? Number(e.target.value) : null })} className="border border-slate-300 rounded px-1 py-1 text-xs">
                        <option value="">—</option>{PERIODS.map((p) => <option key={p} value={p}>P{p}</option>)}
                      </select>
                    </td>
                    <td className="px-3 py-2">
                      <input type="time" value={r.startTime || ''} onChange={(e) => updateOcrRow(i, { startTime: e.target.value })} className="border border-slate-300 rounded px-1 py-1 text-xs w-20" />
                      <input type="time" value={r.endTime || ''} onChange={(e) => updateOcrRow(i, { endTime: e.target.value })} className="border border-slate-300 rounded px-1 py-1 text-xs w-20 ml-1" />
                    </td>
                    <td className="px-3 py-2">
                      <select value={r.subjectId || ''} onChange={(e) => updateOcrRow(i, { subjectId: e.target.value ? Number(e.target.value) : null })} className="border border-slate-300 rounded px-1 py-1 text-xs max-w-36">
                        <option value="">— select —</option>
                        {subjects.map((s) => <option key={s.id} value={s.id}>{s.code}</option>)}
                      </select>
                    </td>
                    <td className="px-3 py-2">
                      <select value={r.facultyId || ''} onChange={(e) => updateOcrRow(i, { facultyId: e.target.value ? Number(e.target.value) : null })} className="border border-slate-300 rounded px-1 py-1 text-xs max-w-32">
                        <option value="">—</option>
                        {faculty.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                      </select>
                    </td>
                    <td className="px-3 py-2">
                      <select value={r.substituteFacultyId || ''} onChange={(e) => updateOcrRow(i, { substituteFacultyId: e.target.value ? Number(e.target.value) : null })} className="border border-slate-300 rounded px-1 py-1 text-xs max-w-32">
                        <option value="">—</option>
                        {faculty.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                      </select>
                    </td>
                    <td className="px-3 py-2">
                      <input value={r.classroom || ''} onChange={(e) => updateOcrRow(i, { classroom: e.target.value })} className="border border-slate-300 rounded px-1 py-1 text-xs w-16" />
                    </td>
                    <td className="px-3 py-2 text-xs text-red-600">{r.error || ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-5 py-4 border-t border-slate-100 flex items-center justify-between">
            <span className="text-sm text-slate-500">{ocrRows.filter((r) => r._selected).length} of {ocrRows.length} rows selected</span>
            <div className="flex gap-2">
              <button onClick={() => setOcrRows(null)} className="px-4 py-2 rounded-lg border border-slate-300 text-sm">Discard</button>
              <button onClick={saveOcrRows} disabled={savingBulk || !ocrRows.some((r) => r._selected && r.subjectId && r.dayOfWeek && r.startTime && r.endTime)}
                className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50">
                {savingBulk ? 'Saving…' : 'Save Selected'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit modal */}
      <Modal open={modalOpen} title={editing ? 'Edit Timetable Entry' : 'Add Timetable Entry'} onClose={() => setModalOpen(false)}
        footer={
          <>
            <button onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg border border-slate-300 text-sm">Cancel</button>
            <button onClick={saveEntry} disabled={!form.subjectId || !form.dayOfWeek || !form.startTime || !form.endTime}
              className="px-4 py-2 rounded-lg bg-navy-600 text-white text-sm font-semibold hover:bg-navy-700 disabled:opacity-50">Save</button>
          </>
        }>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Day</label>
            <select value={form.dayOfWeek} onChange={(e) => setForm({ ...form, dayOfWeek: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm">
              {DAYS.map((d) => <option key={d} value={d}>{DAY_LABEL[d]}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Period</label>
            <select value={form.period} onChange={(e) => setForm({ ...form, period: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm">
              <option value="">—</option>{PERIODS.map((p) => <option key={p} value={p}>P{p}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Start Time</label>
            <input type="time" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">End Time</label>
            <input type="time" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Semester</label>
            <select value={form.semester || semester} onChange={(e) => setForm({ ...form, semester: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm">
              {SEMESTERS.map((s) => <option key={s} value={s}>Sem {s}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Section</label>
            <input value={form.section} onChange={(e) => setForm({ ...form, section: e.target.value.toUpperCase() })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
          </div>
          <div className="col-span-2">
            <label className="block text-xs font-medium text-slate-500 mb-1">Subject</label>
            <select value={form.subjectId} onChange={(e) => setForm({ ...form, subjectId: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm">
              <option value="">— select subject —</option>
              {subjects.map((s) => <option key={s.id} value={s.id}>{s.code} — {s.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Assigned Faculty</label>
            <select value={form.facultyId} onChange={(e) => setForm({ ...form, facultyId: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm">
              <option value="">—</option>
              {faculty.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Substitute (optional)</label>
            <select value={form.substituteFacultyId} onChange={(e) => setForm({ ...form, substituteFacultyId: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm">
              <option value="">— none —</option>
              {faculty.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
          </div>
          <div className="col-span-2">
            <label className="block text-xs font-medium text-slate-500 mb-1">Classroom</label>
            <input value={form.classroom} onChange={(e) => setForm({ ...form, classroom: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
          </div>
        </div>
      </Modal>

      {/* Clear-all confirmation */}
      <Modal open={confirmAll} title="Clear Timetable" onClose={() => setConfirmAll(false)}
        footer={
          <>
            <button onClick={() => setConfirmAll(false)} className="px-4 py-2 rounded-lg border border-slate-300 text-sm">Cancel</button>
            <button onClick={deleteAll} className="px-4 py-2 rounded-lg bg-red-600 text-white text-sm font-semibold hover:bg-red-700">Delete Entire Timetable</button>
          </>
        }>
        <p className="text-sm text-slate-600">
          This will permanently delete {filtered.length} timetable entr{filtered.length === 1 ? 'y' : 'ies'}
          {semester ? ` for Semester ${semester}` : ''}{section ? `, Section ${section}` : ''}.
          This action cannot be undone.
        </p>
      </Modal>
    </div>
  )
}
