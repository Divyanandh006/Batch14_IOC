import { useState } from 'react'
import api from '../services/api.js'
import { useToast } from './Toast.jsx'

const SUGGESTED = [
  'What is my attendance percentage?',
  'Show my semester 5 marks',
  'Which subject has my lowest internal marks?',
  'How many arrears do I have?',
  'What announcements are available for my department?',
  'What is tomorrow\'s timetable?',
  'Show the latest study materials for my semester',
  'What are my upcoming college events?',
]

/** Shared AI chat for student & staff assistants. endpoint: /student/assistant or /staff/assistant */
export default function AssistantChat({ endpoint, suggestions = SUGGESTED, studentClick }) {
  const [messages, setMessages] = useState([
    { type: 'bot', text: 'Hello! Ask me about your academic records, attendance, marks, announcements, timetable, materials or events. I only use your authorized data.' },
  ])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const toast = useToast()

  const scroll = () => setTimeout(() => {
    document.getElementById('chat-bottom')?.scrollIntoView({ behavior: 'smooth' })
  }, 50)

  const push = (m) => { setMessages((x) => [...x, m]); scroll() }

  const ask = async (q) => {
    const question = (q ?? input).trim()
    if (!question || busy) return
    push({ type: 'user', text: question })
    setInput('')
    setBusy(true)
    try {
      const { data } = await api.post(endpoint, { question })
      push({ type: 'bot', text: data.answer, table: data.table, columns: data.columns })
    } catch {
      push({ type: 'bot', text: 'Sorry, I could not process that right now.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col h-[calc(100vh-14rem)] bg-white rounded-xl border border-blue-100 shadow-sm overflow-hidden">
      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.type === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${
              m.type === 'user' ? 'bg-navy-600 text-white rounded-br-md' : 'bg-slate-100 text-slate-800 rounded-bl-md'
            }`}>
              <div className="whitespace-pre-line">{m.text}</div>
              {m.table && m.table.length > 0 && (
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full text-xs border border-slate-200 rounded">
                    <thead>
                      <tr className="bg-slate-50">
                        {m.columns.map((c) => (
                          <th key={c} className="px-2 py-1.5 text-left font-semibold text-slate-600 border-b">{c}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {m.table.map((row, ri) => (
                        <tr key={ri} className="border-b border-slate-100">
                          {m.columns.map((c) => (
                            <td key={c} className="px-2 py-1.5 text-slate-700">{String(row[c] ?? '—')}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        ))}
        {busy && <div className="text-xs text-slate-400">Thinking…</div>}
        <div id="chat-bottom" />
      </div>

      <div className="px-5 pb-2 flex flex-wrap gap-2">
        {suggestions.map((s) => (
          <button key={s} onClick={() => ask(s)}
            className="text-xs px-3 py-1.5 rounded-full border border-blue-200 text-navy-700 bg-blue-50 hover:bg-blue-100">
            {s}
          </button>
        ))}
      </div>

      <form onSubmit={(e) => { e.preventDefault(); ask() }} className="p-4 border-t border-slate-100 flex gap-3">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about your academics…"
          className="flex-1 px-4 py-3 rounded-xl border border-slate-300 focus:border-navy-500 focus:ring-2 focus:ring-navy-200 outline-none text-sm"
          disabled={busy}
        />
        <button type="submit" disabled={busy || !input.trim()}
          className="px-6 py-3 rounded-xl bg-navy-600 text-white font-semibold text-sm hover:bg-navy-700 disabled:opacity-50">
          Send
        </button>
      </form>
    </div>
  )
}
