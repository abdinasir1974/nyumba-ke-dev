import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { Shield } from 'lucide-react'
import { AgentRegisterFormFull } from '@/components/agent/AgentRegisterFormFull'

export const metadata: Metadata = {
  title:       'Become an Agent — Nyumba.ke',
  description: "Register as a verified property agent on Nyumba.ke. Join Kenya's leading real estate platform.",
}

export default async function AgentRegisterPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/?auth=login&next=/register/agent')
  }

  // Ensure user row exists in public.users (auth trigger may not have fired)
  const { data: existingUser } = await supabase
    .from('users')
    .select('id')
    .eq('id', user.id)
    .maybeSingle()

  if (!existingUser) {
    await supabase.from('users').insert({
      id:        user.id,
      email:     user.email!,
      full_name: user.user_metadata?.full_name || '',
      role:      'agent',
    })
  }

  // Already registered — send to dashboard
  const { data: existing } = await supabase
    .from('agents')
    .select('id')
    .eq('user_id', user.id)
    .maybeSingle()

  if (existing) {
    redirect('/dashboard')
  }

  return (
    <div style={{ background: '#FAFAF7', minHeight: 'calc(100vh - 64px)' }}>
      {/* Page header */}
      <div
        className="py-10 text-center text-white"
        style={{ background: 'linear-gradient(150deg, #142D22 0%, #265C3E 100%)' }}
      >
        <div
          className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl"
          style={{ background: 'rgba(255,255,255,0.15)' }}
        >
          <Shield className="h-7 w-7 text-white" />
        </div>
        <h1 className="font-display font-bold text-3xl">Become a Nyumba.ke Agent</h1>
        <p className="mt-2 text-sm" style={{ color: 'rgba(255,255,255,0.70)' }}>
          List properties · Earn commissions · Grow your business
        </p>
      </div>

      {/* Form card */}
      <div className="mx-auto max-w-2xl px-4 py-10">
        <div
          className="rounded-2xl border bg-white p-6 sm:p-8"
          style={{ borderColor: '#E9E3DA' }}
        >
          <AgentRegisterFormFull />
        </div>
      </div>
    </div>
  )
}
