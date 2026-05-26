'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Heart } from 'lucide-react'
import toast from 'react-hot-toast'

interface SaveButtonProps {
  propertyId: string
  initialSaved?: boolean
}

export function SaveButton({ propertyId, initialSaved = false }: SaveButtonProps) {
  const [saved, setSaved] = useState(initialSaved)
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  async function handleClick(e: React.MouseEvent) {
    e.preventDefault()
    e.stopPropagation()
    if (loading) return
    setLoading(true)

    const res = await fetch('/api/saved-properties', {
      method: saved ? 'DELETE' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ property_id: propertyId }),
    })

    if (res.status === 401) {
      router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`)
      setLoading(false)
      return
    }

    if (!res.ok) {
      toast.error('Something went wrong. Please try again.')
      setLoading(false)
      return
    }

    setSaved(prev => !prev)
    toast.success(saved ? 'Removed from saved' : 'Property saved')
    setLoading(false)
  }

  return (
    <button
      onClick={handleClick}
      disabled={loading}
      className="absolute right-3 top-3 rounded-full bg-white/90 p-1.5 shadow backdrop-blur-sm transition hover:text-brand-500 disabled:opacity-60"
      aria-label={saved ? 'Remove from saved' : 'Save property'}
    >
      <Heart
        className={`h-4 w-4 transition-colors ${
          saved ? 'fill-brand-500 text-brand-500' : 'text-gray-400'
        }`}
      />
    </button>
  )
}
