export default function DashboardCard({ title, value, subtitle, icon }) {
  return (
    <div className="bg-white rounded-xl border border-blue-100 shadow-sm p-5 flex items-start justify-between">
      <div>
        <div className="text-sm text-slate-500 font-medium">{title}</div>
        <div className="mt-2 text-3xl font-bold text-navy-950">{value ?? '—'}</div>
        {subtitle && <div className="mt-1 text-xs text-slate-400">{subtitle}</div>}
      </div>
      <div className="w-11 h-11 rounded-lg bg-navy-50 text-navy-600 flex items-center justify-center text-xl">
        {icon}
      </div>
    </div>
  )
}
