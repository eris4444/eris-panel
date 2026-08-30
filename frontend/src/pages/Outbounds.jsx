import { useEffect, useState } from 'react'
import { Plus, Pencil, Trash2, ArrowUpRight, Star } from 'lucide-react'
import { toast } from 'sonner'
import api from '../api/client'
import OutboundModal from '../components/OutboundModal.jsx'

export default function Outbounds() {
  const [outbounds, setOutbounds] = useState([])
  const [creating, setCreating] = useState(false)
  const [editing, setEditing] = useState(null)

  const load = async () => {
    const { data } = await api.get('/outbounds')
    setOutbounds(data)
  }

  useEffect(() => {
    load()
  }, [])

  const remove = async (ob) => {
    if (!confirm(`اوت‌باند «${ob.tag}» حذف شود؟`)) return
    await api.delete(`/outbounds/${ob.id}`)
    toast.success('حذف شد')
    load()
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">اوت‌باندها</h1>
          <p className="text-eris-muted text-sm mt-1">مسیر خروجی ترافیک Xray (freedom, socks, wireguard, ...)</p>
        </div>
        <button
          onClick={() => setCreating(true)}
          className="flex items-center gap-2 bg-gradient-to-l from-eris-primary to-eris-accent rounded-xl px-4 py-2 text-sm font-semibold text-white shadow-glow"
        >
          <Plus className="w-4 h-4" /> اوت‌باند جدید
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {outbounds.map((ob) => (
          <div key={ob.id} className="glass card-hover rounded-2xl p-5">
            <div className="flex items-start justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-eris-accent/20 to-eris-primary/10 flex items-center justify-center">
                <ArrowUpRight className="w-5 h-5 text-eris-accent" />
              </div>
              <div className="flex gap-1">
                <button onClick={() => setEditing(ob)} className="p-1.5 rounded-lg border border-eris-border hover:bg-white/5">
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button onClick={() => remove(ob)} className="p-1.5 rounded-lg border border-eris-border hover:bg-eris-danger/15 hover:text-eris-danger">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <div className="font-bold flex items-center gap-1.5">
              {ob.tag}
              {ob.is_default && <Star className="w-3.5 h-3.5 text-eris-warning fill-eris-warning" />}
            </div>
            <div className="text-xs text-eris-muted mb-3">{ob.is_default ? 'پیش‌فرض' : 'ثانویه'}</div>
            <span className="px-2 py-1 rounded-md bg-eris-card border border-eris-border text-eris-muted text-[11px]">
              {ob.protocol}
            </span>
          </div>
        ))}
        {outbounds.length === 0 && (
          <div className="col-span-full text-center py-16 text-eris-muted glass rounded-2xl">
            <ArrowUpRight className="w-8 h-8 mx-auto mb-2 opacity-50" />
            هنوز اوت‌باندی ساخته نشده (به‌صورت پیش‌فرض از freedom مستقیم استفاده می‌شود)
          </div>
        )}
      </div>

      {creating && (
        <OutboundModal
          onClose={() => setCreating(false)}
          onSaved={() => {
            setCreating(false)
            load()
          }}
        />
      )}
      {editing && (
        <OutboundModal
          outbound={editing}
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
