'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Chrome } from 'lucide-react'
import toast from 'react-hot-toast'

interface AuthModalProps {
  open: boolean
  onClose: () => void
  mode?: 'login' | 'signup'
  redirectTo?: string
  title?: string
  description?: string
}

const inputCls = 'w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20'

export function AuthModal({ open, onClose, mode = 'login', redirectTo, title, description }: AuthModalProps) {
  const router = useRouter()
  const supabase = createClient()

  const [tab, setTab]           = useState<'login' | 'signup'>(mode)
  const [name, setName]         = useState('')
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading]   = useState(false)
  const [error, setError]       = useState<string | null>(null)
  const [emailSent, setEmailSent] = useState(false)

  function reset() {
    setName(''); setEmail(''); setPassword(''); setError(null); setEmailSent(false)
  }

  function switchTab(t: 'login' | 'signup') {
    setTab(t)
    setError(null)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)

    if (tab === 'login') {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) { setError(error.message); setLoading(false); return }
      onClose(); reset()
      router.push(redirectTo ?? '/dashboard')
      router.refresh()
    } else {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: name } },
      })
      if (error) { setError(error.message); setLoading(false); return }

      // If email confirmation is disabled, a session exists immediately
      const { data: { session } } = await supabase.auth.getSession()
      if (session) {
        onClose(); reset()
        router.push(redirectTo ?? '/dashboard')
        router.refresh()
      } else {
        setEmailSent(true)
        setLoading(false)
      }
    }
  }

  async function signInWithGoogle() {
    setLoading(true)
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/api/auth/callback${redirectTo ? `?next=${encodeURIComponent(redirectTo)}` : ''}`,
        queryParams: { access_type: 'offline', prompt: 'consent' },
      },
    })
    if (error) { toast.error('Failed to sign in with Google'); setLoading(false) }
  }

  if (emailSent) {
    return (
      <Modal open={open} onClose={() => { onClose(); reset() }} title="Check your email">
        <div className="text-center space-y-4 py-2">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-100">
            <svg className="h-7 w-7 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <p className="text-sm text-gray-600">
            We sent a confirmation link to <strong>{email}</strong>. Click it to activate your account, then sign in.
          </p>
          <button
            type="button"
            onClick={() => { setEmailSent(false); setTab('login') }}
            className="text-sm font-medium text-brand-600 hover:underline"
          >
            Back to sign in
          </button>
        </div>
      </Modal>
    )
  }

  return (
    <Modal
      open={open}
      onClose={() => { onClose(); reset() }}
      title={title ?? (tab === 'login' ? 'Welcome back to Nyumba.ke' : 'Join Nyumba.ke')}
    >
      <div className="space-y-4">
        {description && (
          <p className="text-sm text-gray-500 text-center">{description}</p>
        )}

        {/* Sign in / Create account tabs */}
        <div className="flex rounded-lg border border-gray-200 p-1 gap-1">
          {(['login', 'signup'] as const).map(t => (
            <button
              key={t}
              type="button"
              onClick={() => switchTab(t)}
              className={`flex-1 rounded-md py-1.5 text-sm font-medium transition-colors ${
                tab === t
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {t === 'login' ? 'Sign in' : 'Create account'}
            </button>
          ))}
        </div>

        {/* Email / password form */}
        <form onSubmit={handleSubmit} className="space-y-3">
          {tab === 'signup' && (
            <input
              type="text"
              autoComplete="name"
              required
              value={name}
              onChange={e => setName(e.target.value)}
              className={inputCls}
              placeholder="Full name"
            />
          )}
          <input
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={e => setEmail(e.target.value)}
            className={inputCls}
            placeholder="Email address"
          />
          <input
            type="password"
            autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
            required
            minLength={tab === 'signup' ? 8 : undefined}
            value={password}
            onChange={e => setPassword(e.target.value)}
            className={inputCls}
            placeholder={tab === 'signup' ? 'Password (min 8 characters)' : 'Password'}
          />

          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
              {error}
            </div>
          )}

          <Button type="submit" size="lg" className="w-full" loading={loading}>
            {tab === 'login' ? 'Sign in' : 'Create account'}
          </Button>
        </form>

        {/* Divider */}
        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-gray-200" />
          </div>
          <div className="relative flex justify-center text-xs">
            <span className="bg-white px-3 text-gray-400">or continue with</span>
          </div>
        </div>

        {/* Google — secondary */}
        <Button
          type="button"
          onClick={signInWithGoogle}
          loading={loading}
          variant="outline"
          size="lg"
          className="w-full"
        >
          <Chrome className="h-5 w-5" />
          Continue with Google
        </Button>

        <p className="text-center text-xs text-gray-400">
          By continuing, you agree to our{' '}
          <a href="/terms" className="text-brand-600 hover:underline">Terms of Service</a>
          {' '}and{' '}
          <a href="/privacy" className="text-brand-600 hover:underline">Privacy Policy</a>.
        </p>
      </div>
    </Modal>
  )
}
