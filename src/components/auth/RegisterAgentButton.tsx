'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { AuthModal } from '@/components/auth/AuthModal'

interface Props {
  autoOpen?: boolean
  redirectTo?: string
  className?: string
  style?: React.CSSProperties
  children: React.ReactNode
}

export function RegisterAgentButton({
  autoOpen = false,
  redirectTo = '/register/agent',
  className,
  style,
  children,
}: Props) {
  const router = useRouter()
  const [showModal, setShowModal] = useState(false)

  useEffect(() => {
    if (autoOpen) setShowModal(true)
  }, [autoOpen])

  async function handleClick() {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      router.push(redirectTo)
    } else {
      setShowModal(true)
    }
  }

  return (
    <>
      <button type="button" onClick={handleClick} className={className} style={style}>
        {children}
      </button>
      <AuthModal
        open={showModal}
        onClose={() => setShowModal(false)}
        redirectTo={redirectTo}
        title="Become a Nyumba.ke Agent"
        description="Sign in to start your agent registration. List properties, earn commissions, and grow your business across Kenya."
      />
    </>
  )
}
