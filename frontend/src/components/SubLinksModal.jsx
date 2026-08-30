import { useEffect, useState } from 'react'
import { X, Copy, Link2 } from 'lucide-react'
import { toast } from 'sonner'

export default function SubLinksModal({ user, onClose }) {
  const [info, setInfo] = useState(null)
  const subUrl = `${location.origin}/sub/${user.sub_token}`

  useEffect(() => {
    fetch(`/sub/${user.sub_token}/info`)
      .then((r) => r.json())
      .then(setInfo)
      .catch(() => {})
  }, [])

  const copy = (text) => {
    navigator.clipboard.writeText(text)
    toast.success('کپی شد')
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="glass w-full max-w-lg rounded-2xl p-6 shadow-glow max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-bold text-lg">لینک‌های اشتراک — {user.username}</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-2 mb-4">
          <div className="flex-1 flex items-center gap-2 bg-eris-card border border-eris-border rounded-xl px-3 py-2.5 text-xs overflow-hidden">
            <Link2 className="w-4 h-4 text-eris-secondary shrink-0" />
            <span className="truncate">{subUrl}</span>
          </div>
          <button onClick={() => copy(subUrl)} className="p-2.5 rounded-xl bg-eris-primary/20 border border-eris-primary/40 hover:bg-eris-primary/30">
            <Copy className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2">
          {(info?.links || []).map((link, i) => (
            <div key={i} className="flex items-center gap-2 bg-eris-card border border-eris-border rounded-xl px-3 py-2.5 text-xs">
              <span className="flex-1 truncate font-mono">{link}</span>
              <button onClick={() => copy(link)} className="p-1.5 rounded-lg hover:bg-white/10 shrink-0">
                <Copy className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
          {info && info.links?.length === 0 && (
            <p className="text-eris-muted text-sm text-center py-6">این کاربر به هیچ اینباندی متصل نیست</p>
          )}
        </div>
      </div>
    </div>
  )
}
