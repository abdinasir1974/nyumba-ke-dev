'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/Button'
import toast from 'react-hot-toast'
import type { Profile } from '@/lib/types'

interface AccountFormProps {
  profile: Profile | null
  userId: string
}

export function AccountForm({ profile, userId }: AccountFormProps) {
  const [loading, setLoading] = useState(false)
  const [fullName,     setFullName]     = useState(profile?.full_name ?? '')
  const [phoneNumber,  setPhoneNumber]  = useState(profile?.phone ?? '')
  const [preferredLang, setPreferredLang] = useState(profile?.preferred_lang ?? 'en')
  const [smsAlerts,    setSmsAlerts]    = useState(profile?.notification_prefs?.sms ?? true)
  const [emailAlerts,  setEmailAlerts]  = useState(profile?.notification_prefs?.email ?? true)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)

    const supabase = createClient()
    const { error } = await supabase.from('profiles').upsert({
      id:           userId,
      full_name:    fullName,
      phone: phoneNumber,
      preferred_lang: preferredLang as 'en' | 'sw',
      notification_prefs: { sms: smsAlerts, email: emailAlerts },
      updated_at:   new Date().toISOString(),
    })

    if (error) {
      toast.error('Failed to update profile')
    } else {
      toast.success('Profile updated!')
    }
    setLoading(false)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label className="block text-sm font-medium text-gray-700">Full Name</label>
        <input
          type="text"
          value={fullName}
          onChange={e => setFullName(e.target.value)}
          placeholder="John Kamau"
          className="mt-1 w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm focus:border-brand-500 focus:outline-none"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700">Phone Number (Kenyan)</label>
        <input
          type="tel"
          value={phoneNumber}
          onChange={e => setPhoneNumber(e.target.value)}
          placeholder="0712 345 678"
          className="mt-1 w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm focus:border-brand-500 focus:outline-none"
        />
        <p className="mt-1 text-xs text-gray-400">Used for M-Pesa payments and SMS alerts.</p>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700">Preferred Language</label>
        <select
          value={preferredLang}
          onChange={e => setPreferredLang(e.target.value as 'en' | 'sw')}
          className="mt-1 w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm focus:border-brand-500 focus:outline-none"
        >
          <option value="en">English</option>
          <option value="sw">Kiswahili</option>
        </select>
      </div>

      <fieldset>
        <legend className="text-sm font-medium text-gray-700">Notification Preferences</legend>
        <div className="mt-2 space-y-2">
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={smsAlerts}
              onChange={e => setSmsAlerts(e.target.checked)}
              className="h-4 w-4 rounded border-gray-300 text-brand-600 focus:ring-brand-500"
            />
            <span className="text-sm text-gray-600">SMS alerts (new listings, price drops)</span>
          </label>
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={emailAlerts}
              onChange={e => setEmailAlerts(e.target.checked)}
              className="h-4 w-4 rounded border-gray-300 text-brand-600 focus:ring-brand-500"
            />
            <span className="text-sm text-gray-600">Email notifications</span>
          </label>
        </div>
      </fieldset>

      <Button type="submit" loading={loading} className="w-full sm:w-auto">
        Save Changes
      </Button>
    </form>
  )
}
