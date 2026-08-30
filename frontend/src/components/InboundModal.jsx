import { useState } from 'react'
import { X } from 'lucide-react'
import { toast } from 'sonner'
import api from '../api/client'

const PROTOCOLS = ['vless', 'vmess', 'trojan', 'shadowsocks']
const NETWORKS = ['tcp', 'ws', 'grpc', 'http']
const SECURITY = ['none', 'tls', 'reality']

export default function InboundModal({ inbound, onClose, onSaved }) {
  const isEdit = !!inbound
  const [tag, setTag] = useState(inbound?.tag || '')
  const [protocol, setProtocol] = useState(inbound?.protocol || 'vless')
  const [listenPort, setListenPort] = useState(inbound?.listen_port || 443)
  const [network, setNetwork] = useState(inbound?.network || 'tcp')
  const [security, setSecurity] = useState(inbound?.security || 'none')
  const [remark, setRemark] = useState(inbound?.remark || '')
  const [rawStream, setRawStream] = useState(inbound?.raw_stream_settings || '{}')
  const [saving, setSaving] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    try {
      JSON.parse(rawStream || '{}')
    } catch {
      toast.error('streamSettings باید JSON معتبر باشد')
      return
    }
    setSaving(true)
    try {
      const payload = {
        tag,
        protocol,
        listen_port: Number(listenPort),
        network,
        security,
        remark,
        raw_stream_settings: rawStream,
        enabled: true,
      }
      if (isEdit) await api.put(`/inbounds/${inbound.id}`, payload)
      else await api.post('/inbounds', payload)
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
          <h2 className="font-bold text-lg">{isEdit ? 'ویرایش اینباند' : 'اینباند جدید'}</h2>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label="تگ (یکتا)">
              <input value={tag} onChange={(e) => setTag(e.target.value)} required className="input" />
            </Field>
            <Field label="پورت">
              <input type="number" value={listenPort} onChange={(e) => setListenPort(e.target.value)} required className="input" />
            </Field>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <Field label="پروتکل">
              <select value={protocol} onChange={(e) => setProtocol(e.target.value)} className="input">
                {PROTOCOLS.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </Field>
            <Field label="شبکه">
              <select value={network} onChange={(e) => setNetwork(e.target.value)} className="input">
                {NETWORKS.map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </Field>
            <Field label="امنیت">
              <select value={security} onChange={(e) => setSecurity(e.target.value)} className="input">
                {SECURITY.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>
          </div>

          <Field label="نام نمایشی">
            <input value={remark} onChange={(e) => setRemark(e.target.value)} className="input" />
          </Field>

          <Field label="streamSettings (JSON پیشرفته - اختیاری)">
            <textarea
              value={rawStream}
              onChange={(e) => setRawStream(e.target.value)}
              rows={5}
              className="input font-mono text-xs"
              placeholder='{"network":"ws","wsSettings":{"path":"/ws"}}'
            />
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
