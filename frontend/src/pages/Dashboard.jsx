import { useEffect, useState } from 'react'
import { Cpu, MemoryStick, Users2, Activity, Wifi, WifiOff, Database, Clock3 } from 'lucide-react'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import api from '../api/client'
import StatCard from '../components/StatCard.jsx'
import { formatBytes, formatUptime } from '../utils/format'

export default function Dashboard() {
  const [stats, setStats] = useState(null)
  const [history, setHistory] = useState([])

  const load = async () => {
    try {
      const { data } = await api.get('/system/stats')
      setStats(data)
      setHistory((h) => [...h.slice(-19), { time: new Date().toLocaleTimeString('fa-IR'), cpu: data.cpu_percent, mem: data.mem_percent }])
    } catch {
      /* silent poll error */
    }
  }

  useEffect(() => {
    load()
    const id = setInterval(load, 5000)
    return () => clearInterval(id)
  }, [])

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">داشبورد</h1>
          <p className="text-eris-muted text-sm mt-1">نمای کلی وضعیت سرور و هسته Xray</p>
        </div>
        <div
          className={`flex items-center gap-2 px-4 py-2 rounded-xl glass border ${
            stats?.xray_running ? 'border-eris-success/40 text-eris-success' : 'border-eris-danger/40 text-eris-danger'
          }`}
        >
          {stats?.xray_running ? <Wifi className="w-4 h-4" /> : <WifiOff className="w-4 h-4" />}
          <span className="text-sm font-medium">{stats?.xray_running ? 'هسته فعال است' : 'هسته متوقف است'}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Cpu} label="پردازنده" value={`${stats?.cpu_percent?.toFixed(1) ?? 0}%`} color="primary" />
        <StatCard
          icon={MemoryStick}
          label="حافظه"
          value={`${stats?.mem_percent?.toFixed(1) ?? 0}%`}
          sub={stats ? `${formatBytes(stats.mem_used)} / ${formatBytes(stats.mem_total)}` : ''}
          color="secondary"
        />
        <StatCard icon={Users2} label="کاربران فعال" value={`${stats?.active_users ?? 0} / ${stats?.total_users ?? 0}`} color="accent" />
        <StatCard icon={Database} label="ترافیک کل" value={formatBytes(stats?.total_traffic ?? 0)} color="success" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="glass rounded-2xl p-5 lg:col-span-2">
          <div className="flex items-center gap-2 mb-4">
            <Activity className="w-4 h-4 text-eris-primary" />
            <h2 className="font-semibold text-sm">مصرف منابع (زنده)</h2>
          </div>
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={history}>
              <defs>
                <linearGradient id="cpuGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.5} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="memGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.5} />
                  <stop offset="95%" stopColor="#22d3ee" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2836" />
              <XAxis dataKey="time" tick={{ fill: '#7c8798', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#7c8798', fontSize: 11 }} axisLine={false} tickLine={false} unit="%" />
              <Tooltip contentStyle={{ background: '#131a26', border: '1px solid #1f2836', borderRadius: 12, fontSize: 12 }} />
              <Area type="monotone" dataKey="cpu" name="CPU" stroke="#6366f1" fill="url(#cpuGrad)" strokeWidth={2} />
              <Area type="monotone" dataKey="mem" name="RAM" stroke="#22d3ee" fill="url(#memGrad)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="glass rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Clock3 className="w-4 h-4 text-eris-secondary" />
            <h2 className="font-semibold text-sm">اطلاعات هسته</h2>
          </div>
          <div className="space-y-3 text-sm">
            <Row label="وضعیت" value={stats?.xray_running ? 'در حال اجرا' : 'متوقف'} />
            <Row label="مدت زمان فعالیت" value={formatUptime(stats?.uptime_seconds)} />
            <Row label="مجموع کاربران" value={stats?.total_users ?? 0} />
            <Row label="کاربران فعال" value={stats?.active_users ?? 0} />
          </div>
        </div>
      </div>
    </div>
  )
}

function Row({ label, value }) {
  return (
    <div className="flex items-center justify-between border-b border-eris-border/60 pb-2">
      <span className="text-eris-muted">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  )
}
