import AssistantChat from '../../components/AssistantChat.jsx'

export default function StudentAssistant() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-navy-950">AI Assistant</h1>
        <p className="text-sm text-slate-500">Ask questions about your own attendance, marks, announcements and more</p>
      </div>
      <AssistantChat endpoint="/student/assistant" />
    </div>
  )
}
