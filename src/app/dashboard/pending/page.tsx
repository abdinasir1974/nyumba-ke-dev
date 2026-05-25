import Link from 'next/link'
import { Clock, CheckCircle2 } from 'lucide-react'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Registration Submitted — Nyumba.ke' }

export default function PendingApprovalPage() {
  return (
    <div className="flex items-center justify-center py-16">
      <div className="mx-auto max-w-md w-full text-center">
        <div
          className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full"
          style={{ background: '#E8F3EC' }}
        >
          <Clock className="h-8 w-8" style={{ color: '#265C3E' }} />
        </div>

        <h1 className="font-display font-bold text-2xl" style={{ color: '#1C1917' }}>
          Registration Submitted
        </h1>
        <p className="mt-3 text-sm leading-relaxed" style={{ color: '#78716C' }}>
          Registration submitted. Admin will verify your EARB licence within 1 business day.
        </p>

        <div
          className="mt-6 rounded-2xl border p-5 text-left space-y-3"
          style={{ borderColor: '#E9E3DA', background: 'white' }}
        >
          {[
            'Your EARB licence number and certificate have been received.',
            'Our team will verify your details within 1 business day.',
            "You'll receive an email and SMS once your account is approved.",
          ].map(item => (
            <div key={item} className="flex items-start gap-3">
              <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" style={{ color: '#265C3E' }} />
              <span className="text-sm" style={{ color: '#4C4540' }}>{item}</span>
            </div>
          ))}
        </div>

        <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/dashboard"
            className="rounded-xl px-6 py-2.5 text-sm font-semibold text-white"
            style={{ background: '#265C3E' }}
          >
            Go to Dashboard
          </Link>
          <Link
            href="/"
            className="rounded-xl border px-6 py-2.5 text-sm font-semibold"
            style={{ borderColor: '#E9E3DA', color: '#78716C' }}
          >
            Browse Properties
          </Link>
        </div>
      </div>
    </div>
  )
}
