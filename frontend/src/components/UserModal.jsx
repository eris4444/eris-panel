import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import api from '../api/client'
import { toast } from 'sonner'

export default function UserModal({ user, inbounds, onClose, onSaved }) {
  const isEdit = !!user
  const [username, setUsername] = useState(user?.username || '')
  const [dataLimitGb, setDataLimitGb] = useState(user ? (user.data_limit_bytes / 1073741824).toFixed(2) : '0')
  const [expireAt, setExpireAt] = useState(user?.expire_at ? user.expire_at.slice(0, 10) : '')
  const [note, setNote] = useState(user?.note || '')
  const [inboundIds, setInboundIds] = useState(user?.inbound_ids || [])
  const [status, setStatus] = useState(user?.status || 'active')
  const [saving, setSaving] = useState(false)

  const toggleInbound = (id) => {
    setInboundIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  const submit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const payload = {
        username,
        data_limit_bytes: Math.round(parseFloat(dataLimitGb || '0') * 1073741824),
        expire_at: expireAt ? new Date(expireAt).toISOString() : null,
        note,
        inbound_ids: inboundIds,
      }
      if (isEdit) {
        await api.put(`/users/${user.id}`, { ...payload, status })
      } else {
        await api.post('/users', payload)
      }
      toast.success(isEdit ? 'کاربر بروزرسانی شد' : 'کاربر ساخته شد')
      onSaved()
    } catch (err) {
      toast.error(err?.response?.data?.detail || 'خطا در ذخیره‌سازی')
    } finally {
      setSaving(false)
    }
  }

  useEffect(() => {
    const onEsc = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onEsc)
    return () => window.removeEventListener('keydown', onEsc)
  }, [])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <form onSubmit={submit} className="glass w-full max-w-lg rounded-2xl p-6 shadow-glow max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-bold text-lg">{isEdit ? 'ویرایش کاربر' : 'کاربر جدید'}</h2>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-4">
          <Field label="نام کاربری">
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              disabled={isEdit}
              required
              className="input"
            />
          </Field>

          {isEdit && (
            <Field label="وضعیت">
              <select value={status} onChange={(e) => setStatus(e.target.value)} className="input">
                <option value="active">فعال</option>
                <option value="disabled">غیرفعال</option>
                <option value="limited">اتمام حجم</option>
                <option value="expired">منقضی</option>
              </select>
            </Field>
          )}

          <div className="grid grid-cols-2 gap-3">
            <Field label="محدودیت حجم (GB) — ۰ نامحدود">
              <input type="number" step="0.1" value={dataLimitGb} onChange={(e) => setDataLimitGb(e.target.value)} className="input" />
            </Field>
            <Field label="تاریخ انقضا">
              <input type="date" value={expireAt} onChange={(e) => setExpireAt(e.target.value)} className="input" />
            </Field>
          </div>

          <Field label="یادداشت">
            <input value={note} onChange={(e) => setNote(e.target.value)} className="input" />
          </Field>

          <Field label="اینباندها">
            <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto p-1">
              {inbounds.map((ib) => (
                <button
                  type="button"
                  key={ib.id}
                  onClick={() => toggleInbound(ib.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs border transition ${
                    inboundIds.includes(ib.id)
                      ? 'bg-eris-primary/20 border-eris-primary text-white'
                      : 'border-eris-border text-eris-muted hover:border-eris-primary/50'
                  }`}
                >
                  {ib.remark || ib.tag} · {ib.protocol}
                </button>
              ))}
              {inbounds.length === 0 && <span className="text-xs text-eris-muted">ابتدا یک اینباند بسازید</span>}
            </div>
          </Field>
        </div>

        <div className="flex gap-3 mt-6">
          <button
            type="submit"
            disabled={saving}
            className="flex-1 bg-gradient-to-l from-eris-primary to-eris-accent rounded-xl py-2.5 font-semibold text-white shadow-glow disabled:opacity-60"
          >
            {saving ? 'در حال ذخیره...' : 'ذخیره'}
          </button>
          <button type="button" onClick={onClose} className="px-5 rounded-xl border border-eris-border text-eris-muted hover:bg-white/5">
            انصراف
          </button>
        </div>
      </form>
    </div>
  )
}

function Field({ label, children }) {
  return (
    <div>
      <label className="block text-xs text-eris-muted mb-1.5">{label}</label>
      {children}
    </div>
  )
}
