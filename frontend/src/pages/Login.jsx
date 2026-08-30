import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { ShieldCheck, Lock, User, Loader2 } from 'lucide-react'
import { useAuth } from '../store/auth'

export default function Login() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const login = useAuth((s) => s.login)
  const navigate = useNavigate()

  const onSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await login(username, password)
      toast.success('خوش آمدید')
      navigate('/')
    } catch {
      toast.error('نام کاربری یا رمز عبور اشتباه است')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-eris-bg bg-grid-glow relative overflow-hidden">
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-eris-primary/30 rounded-full blur-3xl animate-float" />
      <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-eris-secondary/20 rounded-full blur-3xl animate-float" style={{ animationDelay: '2s' }} />

      <form onSubmit={onSubmit} className="glass relative z-10 w-[92%] max-w-sm rounded-2xl p-8 shadow-glow">
        <div className="flex flex-col items-center mb-6">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-eris-primary to-eris-accent flex items-center justify-center shadow-glow mb-4">
            <ShieldCheck className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-gradient">Eris Panel</h1>
          <p className="text-eris-muted text-sm mt-1">مدیریت هسته‌ی Xray</p>
        </div>

        <div className="space-y-4">
          <div className="relative">
            <User className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-eris-muted" />
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="نام کاربری"
              className="w-full bg-eris-card border border-eris-border rounded-xl py-3 pr-10 pl-3 text-sm focus:outline-none focus:ring-2 focus:ring-eris-primary/60 transition"
              required
            />
          </div>
          <div className="relative">
            <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-eris-muted" />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="رمز عبور"
              className="w-full bg-eris-card border border-eris-border rounded-xl py-3 pr-10 pl-3 text-sm focus:outline-none focus:ring-2 focus:ring-eris-primary/60 transition"
              required
            />
          </div>

          <button
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 bg-gradient-to-l from-eris-primary to-eris-accent hover:opacity-90 transition rounded-xl py-3 font-semibold text-white shadow-glow disabled:opacity-60"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'ورود'}
          </button>
        </div>

        <p className="text-xs text-eris-muted text-center mt-6">
          پیش‌فرض: admin / admin — پس از ورود حتما تغییر دهید
        </p>
      </form>
    </div>
  )
}
