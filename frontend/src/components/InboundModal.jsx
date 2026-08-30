import { useState } from 'react'
import { X, ClipboardCopy } from 'lucide-react'
import { toast } from 'sonner'
import api from '../api/client'

const PROTOCOLS = ['vless', 'vmess', 'trojan', 'shadowsocks']
const NETWORKS = ['tcp', 'ws', 'grpc', 'http']
const SECURITY = ['none', 'tls', 'reality']

function parseJson(text) {
  try {
    return JSON.parse(text || '{}')
  } catch {
    return {}
  }
}

export default function InboundModal({ inbound, outbounds = [], onClose, onSaved }) {
  const isEdit = !!inbound
  const [tag, setTag] = useState(inbound?.tag || '')
  const [protocol, setProtocol] = useState(inbound?.protocol || 'vless')
  const [listenPort, setListenPort] = useState(inbound?.listen_port || 443)
  const [network, setNetwork] = useState(inbound?.network || 'tcp')
  const [security, setSecurity] = useState(inbound?.security || 'none')
  const [remark, setRemark] = useState(inbound?.remark || '')
  const [rawStream, setRawStream] = useState(inbound?.raw_stream_settings || '{}')
  const [outboundTag, setOutboundTag] = useState(inbound?.outbound_tag || '')
  const [saving, setSaving] = useState(false)

  const initialTls = parseJson(inbound?.raw_stream_settings)?.tlsSettings?.certificates?.[0] || {}
  const [certFile, setCertFile] = useState(initialTls.certificateFile || '')
  const [keyFile, setKeyFile] = useState(initialTls.keyFile || '')
  const [fetchingPanelCert, setFetchingPanelCert] = useState(false)

  const usePanelCert = async () => {
    setFetchingPanelCert(true)
    try {
      const { data } = await api.get('/system/panel-cert')
      if (!data.fullchain || !data.privkey) {
        toast.error('پنل گواهی SSL ندارد — اول باید هنگام نصب یا دستی برای خود پنل SSL تنظیم شود')
        return
      }
      setCertFile(data.fullchain)
      setKeyFile(data.privkey)
      toast.success('مسیر گواهی پنل کپی شد')
    } catch {
      toast.error('خطا در دریافت گواهی پنل')
    } finally {
      setFetchingPanelCert(false)
    }
  }

  const submit = async (e) => {
    e.preventDefault()
    let parsedStream
    try {
      parsedStream = JSON.parse(rawStream || '{}')
    } catch {
      toast.error('streamSettings باید JSON معتبر باشد')
      return
    }
    if (security === 'tls' && (certFile || keyFile)) {
      parsedStream.tlsSettings = {
        ...(parsedStream.tlsSettings || {}),
        certificates: [{ certificateFile: certFile, keyFile: keyFile }],
      }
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
        raw_stream_settings: JSON.stringify(parsedStream),
        outbound_tag: outboundTag || null,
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

          <Field label="مسیر خروجی (روتینگ به اوت‌باند)">
            <select value={outboundTag} onChange={(e) => setOutboundTag(e.target.value)} className="input">
              <option value="">پیش‌فرض (بدون قانون خاص)</option>
              <option value="blocked">مسدود کردن (blocked)</option>
              {outbounds.map((ob) => (
                <option key={ob.id} value={ob.tag}>
                  {ob.tag} ({ob.protocol}){ob.is_default ? ' — پیش‌فرض' : ''}
                </option>
              ))}
            </select>
          </Field>

          {security === 'tls' && (
            <div className="space-y-3 rounded-xl border border-eris-border p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-eris-muted">گواهی TLS</span>
                <button
                  type="button"
                  onClick={usePanelCert}
                  disabled={fetchingPanelCert}
                  className="flex items-center gap-1.5 text-[11px] px-2.5 py-1.5 rounded-lg bg-eris-primary/15 border border-eris-primary/40 hover:bg-eris-primary/25 transition disabled:opacity-60"
                >
                  <ClipboardCopy className="w-3 h-3" />
                  استفاده از سرتیفیکیت پنل
                </button>
              </div>
              <Field label="مسیر فایل certificate (fullchain.pem)">
                <input
                  value={certFile}
                  onChange={(e) => setCertFile(e.target.value)}
                  className="input font-mono text-xs"
                  placeholder="/etc/letsencrypt/live/domain/fullchain.pem"
                />
              </Field>
              <Field label="مسیر فایل private key">
                <input
                  value={keyFile}
                  onChange={(e) => setKeyFile(e.target.value)}
                  className="input font-mono text-xs"
                  placeholder="/etc/letsencrypt/live/domain/privkey.pem"
                />
              </Field>
            </div>
          )}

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
