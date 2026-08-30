import { useEffect, useState } from 'react'
import { Plus, Pencil, Trash2, Network, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import api from '../api/client'
import InboundModal from '../components/InboundModal.jsx'

export default function Inbounds() {
  const [inbounds, setInbounds] = useState([])
  const [outbounds, setOutbounds] = useState([])
  const [creating, setCreating] = useState(false)
  const [editing, setEditing] = useState(null)
  const [restarting, setRestarting] = useState(false)

  const load = async () => {
    const [ib, ob] = await Promise.all([api.get('/inbounds'), api.get('/outbounds')])
    setInbounds(ib.data)
    setOutbounds(ob.data)
  }

  useEffect(() => {
    load()
  }, [])

  const remove = async (ib) => {
    if (!confirm(`اینباند «${ib.tag}» حذف شود؟`)) return
    await api.delete(`/inbounds/${ib.id}`)
    toast.success('حذف شد')
    load()
  }

  const restart = async () => {
    setRestarting(true)
    try {
      await api.post('/system/xray/restart')
      toast.success('هسته Xray بازسازی شد')
    } catch {
      toast.error('راه‌اندازی مجدد ناموفق بود')
    } finally {
      setRestarting(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">اینباندها</h1>
          <p className="text-eris-muted text-sm mt-1">پیکربندی پروتکل‌ها و پورت‌های Xray</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={restart}
            disabled={restarting}
            className="flex items-center gap-2 border border-eris-border rounded-xl px-4 py-2 text-sm hover:bg-white/5 transition"
          >
            <RefreshCw className={`w-4 h-4 ${restarting ? 'animate-spin' : ''}`} /> بازسازی هسته
          </button>
          <button
            onClick={() => setCreating(true)}
            className="flex items-center gap-2 bg-gradient-to-l from-eris-primary to-eris-accent rounded-xl px-4 py-2 text-sm font-semibold text-white shadow-glow"
          >
            <Plus className="w-4 h-4" /> اینباند جدید
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {inbounds.map((ib) => (
          <div key={ib.id} className="glass card-hover rounded-2xl p-5">
            <div className="flex items-start justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-eris-primary/20 to-eris-secondary/10 flex items-center justify-center">
                <Network className="w-5 h-5 text-eris-secondary" />
              </div>
              <div className="flex gap-1">
                <button onClick={() => setEditing(ib)} className="p-1.5 rounded-lg border border-eris-border hover:bg-white/5">
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button onClick={() => remove(ib)} className="p-1.5 rounded-lg border border-eris-border hover:bg-eris-danger/15 hover:text-eris-danger">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <div className="font-bold">{ib.remark || ib.tag}</div>
            <div className="text-xs text-eris-muted mb-3">{ib.tag}</div>
            <div className="flex flex-wrap gap-1.5 text-[11px]">
              <Badge>{ib.protocol}</Badge>
              <Badge>:{ib.listen_port}</Badge>
              <Badge>{ib.network}</Badge>
              <Badge>{ib.security}</Badge>
              {ib.outbound_tag && <Badge>{'->'} {ib.outbound_tag}</Badge>}
            </div>
          </div>
        ))}
        {inbounds.length === 0 && (
          <div className="col-span-full text-center py-16 text-eris-muted glass rounded-2xl">
            <Network className="w-8 h-8 mx-auto mb-2 opacity-50" />
            هنوز اینباندی ساخته نشده است
          </div>
        )}
      </div>

      {creating && (
        <InboundModal
          outbounds={outbounds}
          onClose={() => setCreating(false)}
          onSaved={() => {
            setCreating(false)
            load()
          }}
        />
      )}
      {editing && (
        <InboundModal
          inbound={editing}
          outbounds={outbounds}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null)
            load()
          }}
        />
      )}
    </div>
  )
}

function Badge({ children }) {
  return <span className="px-2 py-1 rounded-md bg-eris-card border border-eris-border text-eris-muted">{children}</span>
}
