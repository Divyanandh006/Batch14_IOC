import { useEffect, useState } from 'react'
import api from '../../services/api.js'

const DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']

export default function StudentTimetable() {
  const [entries, setEntries] = useState([])
  const [semester, setSemester] = useState('')

  useEffect(() => {
    api.get('/student/timetable', { params: semester ? { semester } : {} })
      .then((r) => setEntries(r.data)).catch(() => {})
  }, [semester])

  const byDay = DAYS.map((day) => ({ day, entries: entries.filter((e) => e.dayOfWeek === day).sort((a, b) => a.startTime.localeCompare(b.startTime)) }))

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-navy-950">My Timetable</h1>
          <p className="text-sm text-slate-500">Weekly class schedule</p>
        </div>
        <input type="number" value={semester} onChange={(e) => setSemester(e.target.value)} placeholder="Semester" min="1" max="12"
          className="px-3 py-2 rounded-lg border border-slate-300 text-sm w-32" />
      </div>

      {entries.length === 0 ? (
        <div className="bg-white rounded-xl border border-blue-100 p-8 text-center text-slate-400">
          No timetable published for your semester yet.
        </div>
      ) : (
        <div className="grid grid-cols-7 gap-2">
          {byDay.map(({ day, entries: list }) => (
            <div key={day} className="bg-white rounded-xl border border-blue-100 p-3 min-h-40">
              <div className="text-xs font-bold text-navy-700 mb-2 text-center">{day}</div>
              <div className="space-y-2">
                {list.map((e) => (
                  <div key={e.id} className="bg-emerald-50 rounded-lg p-2 text-xs">
                    <div className="font-semibold text-emerald-900">{e.startTime}–{e.endTime}</div>
                    <div className="text-emerald-700">{e.subjectCode}</div>
                    {e.classroom && <div className="text-slate-400">{e.classroom}</div>}
                  </div>
                ))}
                {list.length === 0 && <div className="text-xs text-slate-300 text-center py-4">—</div>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
