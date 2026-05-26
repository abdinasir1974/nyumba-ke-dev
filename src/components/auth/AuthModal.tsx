'use client'

import { useState } from 'react'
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

export function AuthModal({ open, onClose, mode = 'login', redirectTo, title, description }: AuthModalProps) {
  const [loading, setLoading] = useState(false)
  const supabase = createClient()

  async function signInWithGoogle() {
    setLoading(true)
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/api/auth/callback${redirectTo ? `?next=${redirectTo}` : ''}`,
        queryParams: {
          access_type: 'offline',
          prompt:      'consent',
        },
      },
    })
    if (error) {
      toast.error('Failed to sign in with Google')
      setLoading(false)
    }
    // Browser will redirect — no need to set loading false on success
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title ?? (mode === 'login' ? 'Welcome back to Nyumba.ke' : 'Join Nyumba.ke')}
    >
      <div className="space-y-5">
        <p className="text-sm text-gray-500 text-center">
          {description ?? (mode === 'login'
            ? 'Sign in to save properties, contact agents, and manage your listings.'
            : 'Create your free account to buy, sell, or rent property across Kenya.')}
        </p>

        <Button
          onClick={signInWithGoogle}
          loading={loading}
          variant="outline"
          size="lg"
          className="w-full"
        >
          <Chrome className="h-5 w-5" />
          Continue with Google
        </Button>

        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-gray-200" />
          </div>
          <div className="relative flex justify-center text-xs">
            <span className="bg-white px-3 text-gray-400">More sign-in options coming soon</span>
          </div>
        </div>

        <p className="text-center text-xs text-gray-400">
          By continuing, you agree to our{' '}
          <a href="/terms" className="text-brand-600 hover:underline">Terms of Service</a>
          {' '}and{' '}
          <a href="/privacy" className="text-brand-600 hover:underline">Privacy Policy</a>.
        </p>

        <div className="rounded-xl bg-green-50 p-3 text-center">
          <p className="text-xs font-medium text-forest-700">
            M-Pesa payments · Swahili support · All 47 counties
          </p>
        </div>
      </div>
    </Modal>
  )
}
