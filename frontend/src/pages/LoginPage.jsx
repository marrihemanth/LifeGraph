import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { Activity, Eye, EyeOff, Building2, Mail, Lock, User, Phone, MapPin, ArrowRight, Heart } from 'lucide-react'

export default function LoginPage() {
  const navigate = useNavigate()
  const [isSignUp, setIsSignUp] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(null)
  const [error, setError] = useState(null)
  const [forgotToast, setForgotToast] = useState(false)
  const { login } = useAuth()

  const [form, setForm] = useState({
    email: '',
    password: '',
    contactPerson: '',
    role: 'HOSPITAL_STAFF',
  })

  const handle = (field) => (e) => setForm(f => ({ ...f, [field]: e.target.value }))

  const handleForgotPassword = () => {
    setForgotToast(true)
    setTimeout(() => setForgotToast(false), 5000)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setLoading(true)

    if (isSignUp) {
      if (!form.contactPerson || !form.email || !form.password) {
        setError('Please fill in all required fields.')
        setLoading(false)
        return
      }
      if (form.password.length < 6) {
        setError('Password must be at least 6 characters.')
        setLoading(false)
        return
      }

      try {
        const res = await fetch('http://localhost:8080/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name:     form.contactPerson,
            email:    form.email,
            password: form.password,
            role:     form.role,
          }),
        })
        const data = await res.json()

        if (res.status === 201) {
          setSuccess({ type: 'signup', name: form.contactPerson })
        } else {
          setError(data.error || 'Registration failed. Please try again.')
        }
      } catch {
        setError('Could not reach the server. Is the backend running?')
      }
    } else {
      if (!form.email || !form.password) {
        setError('Please enter your email and password.')
        setLoading(false)
        return
      }
      const res = await login(form.email, form.password)
      if (res.success) {
        setSuccess({ type: 'login', name: form.email, role: res.role })
      } else {
        setError(res.error || 'Authentication failed')
      }
    }
    setLoading(false)
  }

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#020617' }}>
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-cyan-500/5 rounded-full blur-3xl" />
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-brand-500/5 rounded-full blur-3xl" />
        </div>

        <div className="relative z-10 text-center max-w-md mx-auto px-4">
          <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-cyan-400/10 border border-cyan-500/30 flex items-center justify-center">
            <span className="text-4xl">✅</span>
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">
            {success.type === 'signup' ? 'Account Created!' : 'Welcome Back!'}
          </h2>
          <p className="text-gray-400 mb-8">
            {success.type === 'signup'
              ? `Account for ${success.name} has been registered. You can now sign in.`
              : `Authenticated as ${success.name}. Redirecting to dashboard…`
            }
          </p>
          {success.type === 'signup' ? (
            <button
              onClick={() => { setSuccess(null); setIsSignUp(false); setForm(f => ({ ...f, email: form.email, password: '' })) }}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold text-sm transition-all shadow-[0_0_25px_rgba(34,211,238,0.15)] flex items-center gap-2 mx-auto"
            >
              Go to Login <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              onClick={() => navigate(success.role === 'DRIVER' ? '/driver' : '/')}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold text-sm transition-all shadow-[0_0_25px_rgba(34,211,238,0.15)] flex items-center gap-2 mx-auto"
            >
              Continue <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center relative" style={{ background: '#020617' }}>

      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-cyan-500/[0.04] rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-brand-500/[0.04] rounded-full blur-3xl" />
        <div className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage: `linear-gradient(rgba(34,211,238,0.3) 1px, transparent 1px), linear-gradient(90deg, rgba(34,211,238,0.3) 1px, transparent 1px)`,
            backgroundSize: '60px 60px',
          }}
        />
      </div>

      {forgotToast && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-xl border border-cyan-500/30 bg-cyan-500/10 backdrop-blur text-cyan-300 text-sm flex items-center gap-2 shadow-xl animate-fade-in">
          <span className="text-lg">🔒</span>
          <span>Please contact your <strong>Nodal Administrator</strong> to reset your password.</span>
        </div>
      )}

      <div className="relative z-10 w-full max-w-md mx-auto px-4">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-500/20 to-cyan-400/10 border border-cyan-500/30 flex items-center justify-center shadow-[0_0_20px_rgba(34,211,238,0.15)]">
              <Heart className="h-6 w-6 text-cyan-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white tracking-tight">
                Life<span className="text-cyan-400">Graph</span>
              </h1>
              <p className="text-[10px] uppercase tracking-[0.25em] text-gray-500 font-mono">
                Hospital Network
              </p>
            </div>
          </div>
          <p className="text-gray-400 text-sm mt-4">
            {isSignUp
              ? 'Create your account on the organ transit network'
              : 'Sign in to access the organ transit optimizer'
            }
          </p>
        </div>

        <div className="flex rounded-xl bg-black/40 border border-cyan-500/10 p-1 mb-6">
          <button
            onClick={() => { setIsSignUp(false); setError(null) }}
            className={`flex-1 py-2.5 rounded-lg text-sm font-medium transition-all duration-300 ${
              !isSignUp
                ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 shadow-[0_0_10px_rgba(34,211,238,0.08)]'
                : 'text-gray-500 hover:text-gray-300'
            }`}
          >
            Login
          </button>
          <button
            onClick={() => { setIsSignUp(true); setError(null) }}
            className={`flex-1 py-2.5 rounded-lg text-sm font-medium transition-all duration-300 ${
              isSignUp
                ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 shadow-[0_0_10px_rgba(34,211,238,0.08)]'
                : 'text-gray-500 hover:text-gray-300'
            }`}
          >
            Sign Up
          </button>
        </div>

        <form onSubmit={handleSubmit}
          className="rounded-2xl border border-cyan-500/10 bg-white/[0.02] backdrop-blur-xl p-6 space-y-4 shadow-2xl"
        >
          {isSignUp && (
            <>
              <InputField
                id="contactPerson"
                label="Full Name"
                icon={<User className="h-4 w-4" />}
                placeholder="Your full name"
                value={form.contactPerson}
                onChange={handle('contactPerson')}
                required
              />

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">
                  Role <span className="text-cyan-500">*</span>
                </label>
                <div className="flex gap-2">
                  {['HOSPITAL_STAFF', 'DRIVER'].map(r => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setForm(f => ({ ...f, role: r }))}
                      className={`flex-1 py-2 rounded-lg border text-xs font-semibold transition-all duration-200 ${
                        form.role === r
                          ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-300'
                          : 'border-white/10 bg-black/30 text-gray-500 hover:text-gray-300 hover:border-white/20'
                      }`}
                    >
                      {r === 'HOSPITAL_STAFF' ? '🏥 Staff' : '🚑 Driver'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="border-t border-cyan-500/10 my-2" />
            </>
          )}

          <InputField
            id="email"
            label="Email"
            icon={<Mail className="h-4 w-4" />}
            placeholder="admin@hospital.org"
            value={form.email}
            onChange={handle('email')}
            type="email"
            required
          />

          <div className="relative">
            <InputField
              id="password"
              label="Password"
              icon={<Lock className="h-4 w-4" />}
              placeholder={isSignUp ? 'Min 6 characters' : '••••••••'}
              value={form.password}
              onChange={handle('password')}
              type={showPassword ? 'text' : 'password'}
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword(v => !v)}
              className="absolute right-3 top-[34px] text-gray-500 hover:text-cyan-400 transition-colors"
              tabIndex={-1}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          {!isSignUp && (
            <div className="flex items-center justify-between text-xs">
              <label className="flex items-center gap-2 text-gray-400 cursor-pointer">
                <input type="checkbox" className="rounded border-gray-600 bg-gray-800 text-cyan-500 focus:ring-cyan-500/30" />
                Remember me
              </label>
              <button
                type="button"
                onClick={handleForgotPassword}
                className="text-cyan-400 hover:text-cyan-300 transition-colors"
              >
                Forgot password?
              </button>
            </div>
          )}

          {error && (
            <div className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
              ⚠️ {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold text-sm transition-all duration-300 shadow-[0_0_25px_rgba(34,211,238,0.12)] flex items-center justify-center gap-2"
          >
            {loading ? (
              <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
            ) : (
              <Activity className="h-4 w-4" />
            )}
            {loading
              ? (isSignUp ? 'Creating Account…' : 'Authenticating…')
              : (isSignUp ? 'Create Account' : 'Sign In')
            }
          </button>
        </form>

        <p className="text-center text-xs text-gray-600 mt-6">
          {isSignUp
            ? 'Already on the network? '
            : 'New here? '
          }
          <button
            type="button"
            onClick={() => { setIsSignUp(v => !v); setError(null) }}
            className="text-cyan-400 hover:text-cyan-300 transition-colors font-medium"
          >
            {isSignUp ? 'Sign in' : 'Create account'}
          </button>
        </p>

        <p className="text-center text-[10px] text-gray-700 mt-4 font-mono tracking-wider">
          LIFEGRAPH NETWORK · HYDERABAD REGION · v0.1
        </p>
      </div>

      <style>{`
        @keyframes fade-in {
          from { opacity: 0; transform: translateY(-8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in { animation: fade-in 0.3s ease-out; }
      `}</style>
    </div>
  )
}

function InputField({ id, label, icon, placeholder, value, onChange, type = 'text', required }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-xs font-medium text-gray-400 uppercase tracking-wider">
        {label} {required && <span className="text-cyan-500">*</span>}
      </label>
      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-600">
          {icon}
        </span>
        <input
          id={id}
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
          className="w-full bg-black/40 border border-cyan-500/10 text-white rounded-lg pl-10 pr-3 py-2.5 text-sm
                     placeholder-gray-600 outline-none
                     focus:border-cyan-500/40 focus:shadow-[0_0_10px_rgba(34,211,238,0.08)]
                     transition-all duration-200"
        />
      </div>
    </div>
  )
}
