import { useEffect, useMemo, useState } from 'react'
import { Plus, Search, Pencil, Trash2, Link2, RotateCcw, ShieldOff } from 'lucide-react'
import { toast } from 'sonner'
import api from '../api/client'
import UserModal from '../components/UserModal.jsx'
import SubLinksModal from '../components/SubLinksModal.jsx'
import { formatBytes, statusLabel, statusColor } from '../utils/format'

export default function Users() {
  const [users, setUsers] = useState([])
  const [inbounds, setInbounds] = useState([])
  const [q, setQ] = useState('')
  const [editing, setEditing] = useState(null)
  const [creating, setCreating] = useState(false)
  const [subUser, setSubUser] = useState(null)

  const load = async () => {
    const [u, i] = await Promise.all([api.get('/users'), api.get('/inbounds')])
    setUsers(u.data)
    setInbounds(i.data)
  }

  useEffect(() => {
    load()
  }, [])

  const filtered = useMemo(
    () => users.filter((u) => u.username.toLowerCase().includes(q.toLowerCase())),
    [users, q],
  )

  const remove = async (u) => {
    if (!confirm(`کاربر «${u.username}» حذف شود؟`)) return
    await api.delete(`/users/${u.id}`)
    toast.success('کاربر حذف شد')
    load()
  }

  const resetTraffic = async (u) => {
    await api.post(`/users/${u.id}/reset-traffic`)
    toast.success('ترافیک ریست شد')
    load()
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">کاربران</h1>
          <p className="text-eris-muted text-sm mt-1">مدیریت کاربران و سهمیه‌های ترافیک</p>
        </div>
        <div className="flex gap-2">
          <div className="relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-eris-muted" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="جستجوی کاربر..."
              className="input pr-10 w-56"
            />
          </div>
          <button
            onClick={() => setCreating(true)}
            className="flex items-center gap-2 bg-gradient-to-l from-eris-primary to-eris-accent rounded-xl px-4 py-2 text-sm font-semibold text-white shadow-glow"
          >
            <Plus className="w-4 h-4" /> کاربر جدید
          </button>
        </div>
      </div>

      <div className="glass rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-eris-muted text-xs border-b border-eris-border">
                <th className="text-right font-medium py-3 px-4">کاربر</th>
                <th className="text-right font-medium py-3 px-4">وضعیت</th>
                <th className="text-right font-medium py-3 px-4">مصرف</th>
                <th className="text-right font-medium py-3 px-4">انقضا</th>
                <th className="text-right font-medium py-3 px-4">عملیات</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((u) => {
                const pct = u.data_limit_bytes ? Math.min(100, (u.used_traffic_bytes / u.data_limit_bytes) * 100) : 0
                return (
                  <tr key={u.id} className="border-b border-eris-border/60 hover:bg-white/[0.02] transition">
                    <td className="py-3 px-4">
                      <div className="font-medium">{u.username}</div>
                      {u.note && <div className="text-[11px] text-eris-muted">{u.note}</div>}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2.5 py-1 rounded-lg text-[11px] border ${statusColor(u.status)}`}>
                        {statusLabel(u.status)}
                      </span>
                    </td>
                    <td className="py-3 px-4 min-w-[160px]">
                      <div className="text-xs mb-1">
                        {formatBytes(u.used_traffic_bytes)} / {u.data_limit_bytes ? formatBytes(u.data_limit_bytes) : 'نامحدود'}
                      </div>
                      {u.data_limit_bytes > 0 && (
                        <div className="h-1.5 bg-eris-card rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${pct > 90 ? 'bg-eris-danger' : 'bg-gradient-to-l from-eris-primary to-eris-secondary'}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-eris-muted">
                      {u.expire_at ? new Date(u.expire_at).toLocaleDateString('fa-IR') : 'نامحدود'}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1">
                        <IconBtn title="لینک اشتراک" onClick={() => setSubUser(u)}>
                          <Link2 className="w-3.5 h-3.5" />
                        </IconBtn>
                        <IconBtn title="ریست ترافیک" onClick={() => resetTraffic(u)}>
                          <RotateCcw className="w-3.5 h-3.5" />
                        </IconBtn>
                        <IconBtn title="ویرایش" onClick={() => setEditing(u)}>
                          <Pencil className="w-3.5 h-3.5" />
                        </IconBtn>
                        <IconBtn title="حذف" danger onClick={() => remove(u)}>
                          <Trash2 className="w-3.5 h-3.5" />
                        </IconBtn>
                      </div>
                    </td>
                  </tr>
                )
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="text-center py-10 text-eris-muted">
                    <ShieldOff className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    کاربری یافت نشد
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {creating && (
        <UserModal
          inbounds={inbounds}
          onClose={() => setCreating(false)}
          onSaved={() => {
            setCreating(false)
            load()
          }}
        />
      )}
      {editing && (
        <UserModal
          user={editing}
          inbounds={inbounds}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null)
            load()
          }}
        />
      )}
      {subUser && <SubLinksModal user={subUser} onClose={() => setSubUser(null)} />}
    </div>
  )
}

function IconBtn({ children, onClick, title, danger }) {
  return (
    <button
      title={title}
      onClick={onClick}
      className={`p-2 rounded-lg border border-eris-border transition ${
        danger ? 'hover:bg-eris-danger/15 hover:text-eris-danger hover:border-eris-danger/40' : 'hover:bg-white/5 hover:border-eris-primary/40'
      }`}
    >
      {children}
    </button>
  )
}
