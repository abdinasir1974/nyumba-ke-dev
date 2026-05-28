'use client'

import { useState } from 'react'
import { MessageSquare } from 'lucide-react'
import { Button } from '@/components/ui/Button'

interface Props {
  propertyId: string
  agentId: string | null
  agentWhatsApp?: string | null
  propertyTitle?: string
}

export default function EnquiryForm({ propertyId, agentId, agentWhatsApp, propertyTitle }: Props) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          property_id: propertyId,
          agent_id:    agentId,
          full_name:   name,
          contact_phone: phone,
          message,
        }),
      })

      const json = await res.json()

      if (!res.ok) {
        setError(json.error ?? 'Failed to send enquiry. Please try again.')
        return
      }

      setSuccess(true)
      setName('')
      setPhone('')
      setMessage('')
    } catch (err) {
      console.error(err)
      setError('Failed to send enquiry. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleWhatsApp = () => {
    if (!agentWhatsApp) return
    const text = encodeURIComponent(
      'Hello, I am interested in: ' + (propertyTitle ?? 'this property') +
      '\n' + window.location.href
    )
    window.open('https://wa.me/' + agentWhatsApp + '?text=' + text, '_blank')
  }

  if (success) {
    return (
      <div className="rounded-lg bg-green-50 px-4 py-3 text-center text-sm text-green-700">
        Enquiry sent! The agent will contact you shortly.
      </div>
    )
  }

  if (!open) {
    return (
      <Button variant="outline" className="w-full" onClick={() => setOpen(true)}>
        <MessageSquare className="h-4 w-4" /> Send Enquiry
      </Button>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      {error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600">{error}</p>
      )}
      <input
        required
        type="text"
        placeholder="Your name"
        value={name}
        onChange={e => setName(e.target.value)}
        className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
      />
      <input
        required
        type="tel"
        placeholder="Phone number e.g. 0712345678"
        value={phone}
        onChange={e => setPhone(e.target.value)}
        className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
      />
      <textarea
        rows={3}
        placeholder="I am interested in this property…"
        value={message}
        onChange={e => setMessage(e.target.value)}
        className="w-full resize-none rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
      />
      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="flex-1"
          onClick={() => setOpen(false)}
          disabled={loading}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          size="sm"
          className="flex-1"
          disabled={loading}
        >
          {loading ? 'Sending…' : 'Send'}
        </Button>
      </div>
    </form>
  )
}
