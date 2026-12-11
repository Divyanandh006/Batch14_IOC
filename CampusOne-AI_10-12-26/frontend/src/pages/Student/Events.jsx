import { useEffect, useState } from 'react'
import api from '../../services/api.js'

export default function StudentEvents() {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/student/events').then((r) => setEvents(r.data))
      .catch(() => {}).finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="text-slate-500">Loading…</div>

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-950">College Events</h1>
        <p className="text-sm text-slate-500">Upcoming events and fests</p>
      </div>
      {events.length === 0 ? (
        <div className="bg-white rounded-xl border border-blue-100 p-8 text-center text-slate-400">
          No upcoming events scheduled.
        </div>
      ) : (
        <div className="space-y-4">
          {events.map((e) => (
            <div key={e.id} className="bg-white rounded-xl border border-blue-100 shadow-sm p-5">
              <div className="font-semibold text-navy-950">{e.title}</div>
              {e.description && <p className="mt-1 text-sm text-slate-600">{e.description}</p>}
              <div className="mt-2 text-xs text-slate-400">
                {e.eventDate ? new Date(e.eventDate).toLocaleString() : ''}
                {e.venue ? ` · ${e.venue}` : ''}
                {' · '}{e.departmentName}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
