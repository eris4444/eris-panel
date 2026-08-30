import { useEffect, useState } from 'react'
import { Terminal, Power, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import api from '../api/client'

export default function Settings() {
  const [logs, setLogs] = useState([])
  const [busy, setBusy] = useState(false)

  const loadLogs = async () => {
    try {
      const { data } = await api.get('/system/logs')
      setLogs(data.logs)
    } catch {
      /* ignore */
    }
  }

  useEffect(() => {
    loadLogs()
    const id = setInterval(loadLogs, 4000)
    return () => clearInterval(id)
  }, [])

  const act = async (path, label) => {
    setBusy(true)
    try {
      await api.post(path)
      toast.success(label)
    } catch {
      toast.error('عملیات ناموفق بود')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">تنظیمات</h1>
        <p className="text-eris-muted text-sm mt-1">کنترل هسته Xray و مشاهده لاگ‌ها</p>
      </div>

      <div className="glass rounded-2xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold flex items-center gap-2">
            <Power className="w-4 h-4 text-eris-secondary" /> کنترل هسته
          </h2>
          <div className="flex gap-2">
            <button
              disabled={busy}
              onClick={() => act('/system/xray/restart', 'هسته راه‌اندازی مجدد شد')}
              className="flex items-center gap-2 bg-gradient-to-l from-eris-primary to-eris-accent rounded-xl px-4 py-2 text-sm font-semibold text-white shadow-glow disabled:opacity-60"
            >
              <RefreshCw className="w-4 h-4" /> ری‌استارت
            </button>
            <button
              disabled={busy}
              onClick={() => act('/system/xray/stop', 'هسته متوقف شد')}
              className="flex items-center gap-2 border border-eris-danger/40 text-eris-danger rounded-xl px-4 py-2 text-sm hover:bg-eris-danger/10 disabled:opacity-60"
            >
              <Power className="w-4 h-4" /> توقف
            </button>
          </div>
        </div>
      </div>

      <div className="glass rounded-2xl p-5">
        <h2 className="font-semibold flex items-center gap-2 mb-3">
          <Terminal className="w-4 h-4 text-eris-primary" /> لاگ زنده Xray
        </h2>
        <div className="bg-black/40 rounded-xl p-4 h-80 overflow-y-auto font-mono text-xs text-eris-muted space-y-1">
          {logs.length === 0 && <div>در حال حاضر لاگی موجود نیست...</div>}
          {logs.map((l, i) => (
            <div key={i} className="whitespace-pre-wrap break-all">{l}</div>
          ))}
        </div>
      </div>
    </div>
  )
}
