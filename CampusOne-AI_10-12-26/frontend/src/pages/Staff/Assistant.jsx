import AssistantChat from '../../components/AssistantChat.jsx'

const STAFF_SUGGESTIONS = [
  'Show top performing students',
  'Which students need improvement?',
  'Show students with active arrears',
  'Which students have attendance below 75%?',
  'Show AIML students whose primary domain is Cloud Computing',
  'Find students with a resume uploaded and no arrears',
  'Show students with good LeetCode profiles',
  'Which students participated in hackathons?',
]

export default function StaffAssistant() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-navy-950">AI Assistant</h1>
        <p className="text-sm text-slate-500">Query your authorized students' academic and career data</p>
      </div>
      <AssistantChat endpoint="/staff/assistant" suggestions={STAFF_SUGGESTIONS} />
    </div>
  )
}
