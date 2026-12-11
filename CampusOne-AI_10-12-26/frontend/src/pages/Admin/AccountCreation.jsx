import { useRef, useState } from 'react'
import api from '../../services/api.js'
import { useToast } from '../../components/Toast.jsx'
import Modal from '../../components/Modal.jsx'

const EXAMPLES = [
  'Create student account for Kanimozhi R, admission year 2024, department AIML',
  'Create staff account for Vikram in AIML department',
  'Create 10 student accounts for AIML, admission year 2024, using the uploaded student details',
]

const looksLikeAccountCommand = (cmd) =>
  /\b(create|add|account|student|staff|register|signup|sign up)\b/i.test(cmd)

export default function AccountCreation() {
  const [messages, setMessages] = useState([
    {
      type: 'bot',
      text: 'Hello! Describe the account in plain language, or tap + to upload an Excel file (.xlsx/.xls) with Name, Department and Year columns. I will show a preview before creating anything.',
    },
  ])
  const [input, setInput] = useState('')
  const [pending, setPending] = useState(null)
  const [busy, setBusy] = useState(false)
  const bottomRef = useRef(null)
  const fileRef = useRef(null)
  const toast = useToast()

  // Excel state
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [results, setResults] = useState(null)
  const [excelBusy, setExcelBusy] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)

  const scrollDown = () => setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50)
  const pushMsg = (msg) => { setMessages((m) => [...m, msg]); scrollDown() }

  // ---------- Text-based creation ----------

  const parse = async (command) => {
    setBusy(true)
    try {
      const { data } = await api.post('/admin/ai/parse-command', { command })
      setPending(data)
      if (data.valid) {
        pushMsg({ type: 'bot', text: 'I understood your request. Review the preview below and confirm to create the account.' })
      } else {
        pushMsg({ type: 'bot', text: `I need a bit more information. Missing: ${(data.missingFields || []).join(', ')}.` })
        setPending(null)
      }
      if (data.warnings?.length) pushMsg({ type: 'warn', text: data.warnings.join('\n') })
    } catch (e) {
      pushMsg({ type: 'bot', text: 'Sorry, I could not process that command. Please try again.' })
      toast.error(e.response?.data?.message || 'AI parse failed')
      setPending(null)
    } finally { setBusy(false) }
  }

  const askAssistant = async (question) => {
    setBusy(true)
    try {
      const { data } = await api.post('/admin/assistant', { question })
      let text = data.answer || 'No answer available.'
      if (data.table?.length) {
        text += '\n\n' + data.table.map((r) =>
          (data.columns || Object.keys(r)).map((c) => `${c}: ${r[c]}`).join(' | ')).join('\n')
      }
      pushMsg({ type: 'bot', text })
    } catch {
      pushMsg({ type: 'bot', text: 'Sorry, I could not answer that right now.' })
    } finally { setBusy(false) }
  }

  const execute = async () => {
    if (!pending) return
    setBusy(true)
    try {
      const { data } = await api.post('/admin/ai/execute-account-creation', {
        name: pending.name, role: pending.role,
        departmentCode: pending.departmentCode,
        admissionYear: pending.admissionYear, initial: pending.initial,
      })
      if (data.success) {
        pushMsg({
          type: 'result',
          text: `Account created successfully!\nName: ${data.name}\nEmail (login ID): ${data.email}\nPassword: ${data.temporaryPassword}\n\nStudent password follows the rule: sece + department code + admission year. Share credentials securely.`,
        })
      } else {
        pushMsg({ type: 'result', text: `Account creation failed: ${data.message}` })
      }
      setPending(null)
    } catch (e) {
      pushMsg({ type: 'result', text: `Account creation failed: ${e.response?.data?.message || 'Unknown error'}` })
      setPending(null)
    } finally { setBusy(false) }
  }

  const cancel = () => {
    setPending(null)
    pushMsg({ type: 'bot', text: 'Okay, I cancelled that request. What would you like to do next?' })
  }

  const submit = (e) => {
    e.preventDefault()
    const cmd = input.trim()
    if (!cmd || busy) return
    pushMsg({ type: 'user', text: cmd })
    setInput('')
    if (looksLikeAccountCommand(cmd)) parse(cmd)
    else askAssistant(cmd)
  }

  // ---------- Excel upload ----------

  const downloadTemplate = async () => {
    try {
      const res = await api.get('/admin/accounts/template', { responseType: 'blob' })
      const url = URL.createObjectURL(res.data)
      const a = document.createElement('a')
      a.href = url; a.download = 'account_template.xlsx'; a.click()
      URL.revokeObjectURL(url)
    } catch { toast.error('Could not download template') }
  }

  const uploadExcel = async (f) => {
    if (!f) return
    setExcelBusy(true); setPreview(null); setResults(null)
    try {
      const form = new FormData()
      form.append('file', f)
      const { data } = await api.post('/admin/accounts/upload-excel', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      setPreview(data)
      if (data.validRows === 0) toast.error('No valid rows found in the file')
      else toast.success(`${data.validRows} valid row(s) ready for review`)
      pushMsg({ type: 'bot', text: `Excel file "${f.name}" processed: ${data.totalRows} rows, ${data.validRows} valid, ${data.invalidRows} invalid. Review the preview below.` })
    } catch (e) {
      toast.error(e.response?.data?.message || 'Could not process the Excel file')
      pushMsg({ type: 'warn', text: `Could not process "${f.name}": ${e.response?.data?.message || 'unknown error'}` })
    } finally { setExcelBusy(false) }
  }

  const confirmCreate = async () => {
    if (!preview) return
    setExcelBusy(true)
    try {
      const accounts = preview.rows.filter((r) => r.valid).map((r) => ({
        name: r.name, role: r.role, departmentCode: r.departmentCode,
        admissionYear: r.admissionYear, initial: r.initial,
      }))
      const { data } = await api.post('/admin/accounts/bulk-from-excel', { accounts, source: 'EXCEL' })
      setResults(data); setShowConfirm(false); setPreview(null); setFile(null)
      const ok = data.filter((r) => r.success).length
      const bad = data.length - ok
      toast.success(`${ok}/${data.length} accounts created${bad ? `, ${bad} failed` : ''}`)
      pushMsg({ type: 'result', text: `Bulk creation finished: ${ok} succeeded, ${bad} failed. Download the CSV report for credentials.` })
    } catch (e) {
      toast.error(e.response?.data?.message || 'Bulk creation failed')
    } finally { setExcelBusy(false) }
  }

  const downloadResults = () => {
    if (!results) return
    const lines = ['Name,Email,Password,Status,Message']
    results.forEach((r) => lines.push(`${r.name},${r.email},${r.temporaryPassword || ''},${r.success ? 'SUCCESS' : 'FAILED'},"${(r.message || '').replace(/"/g, '""')}"`))
    const blob = new Blob([lines.join('\n')], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = 'account_creation_results.csv'; a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-950">Account Creation</h1>
        <p className="text-sm text-slate-500">
          Create accounts by typing a request, tapping <span className="font-semibold">+</span> to upload an Excel file,
          or ask college-wide questions.
        </p>
      </div>

      {/* Chat + input */}
      <div className="bg-white rounded-xl border border-blue-100 shadow-sm flex flex-col overflow-hidden" style={{ height: '34rem' }}>
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.map((m, i) => (
            <div key={i} className={`flex ${m.type === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm whitespace-pre-line ${
                m.type === 'user' ? 'bg-navy-600 text-white rounded-br-md'
                : m.type === 'warn' ? 'bg-amber-50 text-amber-800 border border-amber-200 rounded-bl-md'
                : m.type === 'result' ? 'bg-emerald-50 text-emerald-900 border border-emerald-200 rounded-bl-md font-mono text-xs'
                : 'bg-slate-100 text-slate-800 rounded-bl-md'}`}>
                {m.text}
              </div>
            </div>
          ))}

          {pending && pending.valid && (
            <div className="flex justify-start">
              <div className="max-w-[80%] w-full bg-white border-2 border-navy-300 rounded-2xl p-5 shadow-sm">
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-navy-600 font-semibold">Account Preview</span>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${pending.role === 'STUDENT' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'}`}>{pending.role}</span>
                </div>
                <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
                  <div><dt className="text-slate-400 text-xs">Name</dt><dd className="font-medium">{pending.name}</dd></div>
                  <div><dt className="text-slate-400 text-xs">Department</dt><dd className="font-medium">{pending.departmentName} ({pending.departmentCode})</dd></div>
                  <div><dt className="text-slate-400 text-xs">Generated Email</dt><dd className="font-mono text-navy-700">{pending.generatedEmail}</dd></div>
                  {pending.role === 'STUDENT' && <div><dt className="text-slate-400 text-xs">Admission Year</dt><dd className="font-medium">{pending.admissionYear}</dd></div>}
                  {pending.initial && <div><dt className="text-slate-400 text-xs">Initial</dt><dd className="font-medium">{pending.initial}</dd></div>}
                </dl>
                <div className="mt-4 flex gap-3">
                  <button onClick={execute} disabled={busy} className="px-5 py-2 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50">Confirm &amp; Create Account</button>
                  <button onClick={cancel} disabled={busy} className="px-5 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50">Cancel</button>
                </div>
                <p className="mt-3 text-xs text-slate-400">Nothing is created until you confirm. Student password = sece + dept code + admission year.</p>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <div className="px-5 pb-2 flex flex-wrap gap-2">
          {EXAMPLES.map((ex) => (
            <button key={ex} onClick={() => setInput(ex)} className="text-xs px-3 py-1.5 rounded-full border border-blue-200 text-navy-700 bg-blue-50 hover:bg-blue-100">
              {ex.length > 60 ? ex.slice(0, 60) + '…' : ex}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="p-4 border-t border-slate-100 flex gap-3">
          <input type="file" accept=".xlsx,.xls" ref={fileRef} className="hidden"
            onChange={(e) => { const f = e.target.files[0]; if (f) { setFile(f); uploadExcel(f) } e.target.value = '' }} />
          <button type="button" onClick={() => fileRef.current?.click()} disabled={excelBusy}
            title="Upload Excel file"
            className="px-4 py-3 rounded-xl border border-navy-300 text-navy-700 text-lg font-bold hover:bg-navy-50 disabled:opacity-50">
            {excelBusy ? '…' : '+'}
          </button>
          <input value={input} onChange={(e) => setInput(e.target.value)}
            placeholder='e.g. "Create student account for Kanimozhi R, admission year 2024, department AIML" — or ask "how many students per department"'
            className="flex-1 px-4 py-3 rounded-xl border border-slate-300 focus:border-navy-500 focus:ring-2 focus:ring-navy-200 outline-none text-sm"
            disabled={busy} />
          <button type="submit" disabled={busy || !input.trim()}
            className="px-6 py-3 rounded-xl bg-navy-600 text-white font-semibold text-sm hover:bg-navy-700 disabled:opacity-50">
            {busy ? '…' : 'Send'}
          </button>
        </form>
      </div>

      {/* Excel preview */}
      {preview && (
        <div className="bg-white rounded-xl border border-blue-100 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-navy-950">Excel Validation Preview{file ? ` — ${file.name}` : ''}</h2>
              <p className="text-sm text-slate-500">
                {preview.totalRows} rows — <span className="text-emerald-600 font-medium">{preview.validRows} valid</span>,{' '}
                <span className="text-red-600 font-medium">{preview.invalidRows} invalid</span>
              </p>
            </div>
            <button onClick={() => setShowConfirm(true)} disabled={preview.validRows === 0 || excelBusy}
              className="px-5 py-2 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50">
              Create {preview.validRows} Account{preview.validRows === 1 ? '' : 's'}
            </button>
          </div>
          <div className="max-h-96 overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs text-slate-500 uppercase sticky top-0">
                <tr>
                  <th className="px-4 py-2">Row</th><th className="px-4 py-2">Name</th><th className="px-4 py-2">Dept</th>
                  <th className="px-4 py-2">Year</th><th className="px-4 py-2">Generated Email</th><th className="px-4 py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {preview.rows.map((r) => (
                  <tr key={r.rowNumber} className={r.valid ? '' : 'bg-red-50/50'}>
                    <td className="px-4 py-2 text-slate-400">{r.rowNumber}</td>
                    <td className="px-4 py-2 font-medium text-slate-800">{r.name || '—'}</td>
                    <td className="px-4 py-2 text-slate-600">{r.departmentCode || '—'}</td>
                    <td className="px-4 py-2 text-slate-600">{r.admissionYear || '—'}</td>
                    <td className="px-4 py-2 font-mono text-xs text-navy-700">{r.generatedEmail || '—'}</td>
                    <td className="px-4 py-2">
                      {r.valid ? <span className="text-xs text-emerald-600 font-medium">✓ Valid</span>
                        : <span className="text-xs text-red-600" title={r.errors.join('\n')}>✗ {r.errors[0]}{r.errors.length > 1 ? ` +${r.errors.length - 1}` : ''}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Results */}
      {results && (
        <div className="bg-white rounded-xl border border-blue-100 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-navy-950">Creation Results</h2>
              <p className="text-sm text-slate-500">
                {results.filter((r) => r.success).length} succeeded, {results.filter((r) => !r.success).length} failed
              </p>
            </div>
            <button onClick={downloadResults} className="px-4 py-2 rounded-lg border border-navy-300 text-navy-700 text-sm font-medium hover:bg-navy-50">
              Download Report (CSV)
            </button>
          </div>
          <div className="max-h-96 overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs text-slate-500 uppercase sticky top-0">
                <tr><th className="px-4 py-2">Name</th><th className="px-4 py-2">Email</th><th className="px-4 py-2">Password</th><th className="px-4 py-2">Status</th><th className="px-4 py-2">Message</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {results.map((r, i) => (
                  <tr key={i} className={r.success ? '' : 'bg-red-50/50'}>
                    <td className="px-4 py-2 font-medium text-slate-800">{r.name}</td>
                    <td className="px-4 py-2 font-mono text-xs text-navy-700">{r.email || '—'}</td>
                    <td className="px-4 py-2 font-mono text-xs text-slate-600">{r.temporaryPassword || '—'}</td>
                    <td className="px-4 py-2"><span className={`text-xs font-medium ${r.success ? 'text-emerald-600' : 'text-red-600'}`}>{r.success ? '✓ Created' : '✗ Failed'}</span></td>
                    <td className="px-4 py-2 text-xs text-slate-500">{r.message}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Excel format help */}
      <div className="bg-white rounded-xl border border-blue-100 shadow-sm p-5 text-xs text-slate-500 space-y-1">
        <p className="font-semibold text-slate-600">Excel format</p>
        <p>Columns: <span className="font-mono">Name, Department, Year</span> — headers are auto-detected (Name / Student Name / Full Name; Department / Dept / Department Name; Admission Year / Year / Batch Year). Case and spacing don't matter.</p>
        <p>Department accepts a code (AIML, AIDS, CSE, CSBS, CCE) or full name. Year = admission year. Password = <span className="font-mono">sece + dept code + year</span>.</p>
        <button onClick={downloadTemplate} className="mt-2 px-3 py-1.5 rounded-lg border border-navy-300 text-navy-700 font-medium hover:bg-navy-50">Download Template</button>
      </div>

      <Modal open={showConfirm} title="Confirm Bulk Account Creation" onClose={() => setShowConfirm(false)}
        footer={
          <>
            <button onClick={() => setShowConfirm(false)} className="px-4 py-2 rounded-lg border border-slate-300 text-sm">Cancel</button>
            <button onClick={confirmCreate} disabled={excelBusy} className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50">
              {excelBusy ? 'Creating…' : `Create ${preview?.validRows || 0} Accounts`}
            </button>
          </>
        }>
        <p className="text-sm text-slate-600">
          This will create <span className="font-semibold">{preview?.validRows}</span> student account(s) in the database.
          Each gets an institutional password (<span className="font-mono">sece + dept + year</span>) and can log in immediately.
          Re-uploading the same file will not create duplicates. Invalid rows will be skipped.
        </p>
      </Modal>
    </div>
  )
}
