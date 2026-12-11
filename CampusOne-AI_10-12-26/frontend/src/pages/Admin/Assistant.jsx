import AssistantChat from '../../components/AssistantChat.jsx'

const ADMIN_SUGGESTIONS = [
  'What is the overall student performance?',
  'Which department has the highest average marks?',
  'Which department has the lowest attendance?',
  'How many students are placement-ready?',
  'Which students have not uploaded their resumes?',
  'Which students need academic improvement?',
  'Show semester-wise student performance',
  'Give me a complete college performance report',
]

export default function Assistant() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-navy-950">AI Assistant</h1>
        <p className="text-sm text-slate-500">College-wide analytics answered from live database records.</p>
      </div>
      <AssistantChat endpoint="/admin/assistant" suggestions={ADMIN_SUGGESTIONS} />
    </div>
  )
}
