export default function StatCard({ icon: Icon, label, value, sub, color = 'primary' }) {
  const colorMap = {
    primary: 'from-eris-primary/20 to-eris-primary/5 text-eris-primary',
    secondary: 'from-eris-secondary/20 to-eris-secondary/5 text-eris-secondary',
    accent: 'from-eris-accent/20 to-eris-accent/5 text-eris-accent',
    success: 'from-eris-success/20 to-eris-success/5 text-eris-success',
    warning: 'from-eris-warning/20 to-eris-warning/5 text-eris-warning',
  }
  return (
    <div className="glass card-hover rounded-2xl p-5 flex items-center gap-4">
      <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${colorMap[color]} flex items-center justify-center`}>
        <Icon className="w-6 h-6" />
      </div>
      <div className="min-w-0">
        <div className="text-eris-muted text-xs mb-1">{label}</div>
        <div className="text-xl font-bold truncate">{value}</div>
        {sub && <div className="text-[11px] text-eris-muted mt-0.5">{sub}</div>}
      </div>
    </div>
  )
}
