import { useState } from 'react'
import { X, FileInput } from 'lucide-react'
import { toast } from 'sonner'
import api from '../api/client'
import { parseOutboundImport } from '../utils/importOutbound'

const PROTOCOLS = ['freedom', 'blackhole', 'socks', 'http', 'vmess', 'vless', 'trojan', 'shadowsocks', 'wireguard']

export default function OutboundModal({ outbound, onClose, onSaved }) {
  const isEdit = !!outbound
  const [tag, setTag] = useState(outbound?.tag || '')
  const [protocol, setProtocol] = useState(outbound?.protocol || 'freedom')
  const [rawSettings, setRawSettings] = useState(outbound?.raw_settings || '{}')
  const [rawStream, setRawStream] = useState(outbound?.raw_stream_settings || '{}')
  const [isDefault, setIsDefault] = useState(outbound?.is_default || false)
  const [saving, setSaving] = useState(false)
  const [importText, setImportText] = useState('')

  const runImport = () => {
    try {
      const parsed = parseOutboundImport(importText)
      setProtocol(parsed.protocol)
      setRawSettings(JSON.stringify(parsed.settings, null, 2))
      setRawStream(JSON.stringify(parsed.streamSettings, null, 2))
      if (!isEdit && parsed.tag) setTag(parsed.tag)
      setImportText('')
      toast.success('کانفیگ ایمپورت شد — بررسی و ذخیره کنید')
    } catch (err) {
      toast.error(err.message || 'ایمپورت ناموفق بود')
    }
  }

  const submit = async (e) => {
    e.preventDefault()
    try {
      JSON.parse(rawSettings || '{}')
      JSON.parse(rawStream || '{}')
    } catch {
      toast.error('settings و streamSettings باید JSON معتبر باشند')
      return
    }
    setSaving(true)
    try {
      const payload = {
        tag,
        protocol,
        raw_settings: rawSettings,
        raw_stream_settings: rawStream,
        is_default: isDefault,
        enabled: true,
      }
      if (isEdit) await api.put(`/outbounds/${outbound.id}`, payload)
      else await api.post('/outbounds', payload)
      toast.success('ذخیره شد — هسته Xray در حال بازسازی است')
      onSaved()
    } catch (err) {
      toast.error(err?.response?.data?.detail || 'خطا در ذخیره‌سازی')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <form onSubmit={submit} className="glass w-full max-w-lg rounded-2xl p-6 shadow-glow max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-bold text-lg">{isEdit ? 'ویرایش اوت‌باند' : 'اوت‌باند جدید'}</h2>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-4">
          <div className="space-y-2 rounded-xl border border-eris-border p-3">
            <span className="text-xs text-eris-muted">ایمپورت از کانفیگ آماده (لینک vless/vmess/trojan/ss یا JSON اوت‌باند)</span>
            <textarea
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              rows={2}
              className="input font-mono text-xs"
              placeholder="vless://... یا {&quot;protocol&quot;:&quot;vless&quot;,&quot;settings&quot;:{...}}"
            />
            <button
              type="button"
              onClick={runImport}
              disabled={!importText.trim()}
              className="flex items-center gap-1.5 text-[11px] px-2.5 py-1.5 rounded-lg bg-eris-secondary/15 border border-eris-secondary/40 hover:bg-eris-secondary/25 transition disabled:opacity-40"
            >
              <FileInput className="w-3 h-3" />
              ایمپورت و پر کردن فرم
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="تگ (یکتا)">
              <input value={tag} onChange={(e) => setTag(e.target.value)} disabled={isEdit} required className="input" />
            </Field>
            <Field label="پروتکل">
              <select value={protocol} onChange={(e) => setProtocol(e.target.value)} className="input">
                {PROTOCOLS.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </Field>
          </div>

          <Field label="settings (JSON)">
            <textarea
              value={rawSettings}
              onChange={(e) => setRawSettings(e.target.value)}
              rows={5}
              className="input font-mono text-xs"
              placeholder='{"servers":[{"address":"1.2.3.4","port":1080}]}'
            />
          </Field>

          <Field label="streamSettings (JSON - اختیاری)">
            <textarea
              value={rawStream}
              onChange={(e) => setRawStream(e.target.value)}
              rows={3}
              className="input font-mono text-xs"
              placeholder="{}"
            />
          </Field>

          <label className="flex items-center gap-2 text-sm cursor-pointer select-none">
            <input type="checkbox" checked={isDefault} onChange={(e) => setIsDefault(e.target.checked)} className="accent-eris-primary w-4 h-4" />
            اوت‌باند پیش‌فرض (مسیر خروجی اصلی ترافیک)
          </label>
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
