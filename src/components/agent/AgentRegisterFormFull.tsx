'use client'

import { useState, useRef, type ChangeEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Check, Upload, ChevronRight, ChevronLeft, Paperclip } from 'lucide-react'
import toast from 'react-hot-toast'

const KENYA_COUNTIES = [
  'Baringo', 'Bomet', 'Bungoma', 'Busia', 'Elgeyo-Marakwet',
  'Embu', 'Garissa', 'Homa Bay', 'Isiolo', 'Kajiado',
  'Kakamega', 'Kericho', 'Kiambu', 'Kilifi', 'Kirinyaga',
  'Kisii', 'Kisumu', 'Kitui', 'Kwale', 'Laikipia',
  'Lamu', 'Machakos', 'Makueni', 'Mandera', 'Marsabit',
  'Meru', 'Migori', 'Mombasa', "Murang'a", 'Nairobi',
  'Nakuru', 'Nandi', 'Narok', 'Nyamira', 'Nyandarua',
  'Nyeri', 'Samburu', 'Siaya', 'Taita-Taveta', 'Tana River',
  'Tharaka-Nithi', 'Trans Nzoia', 'Turkana', 'Uasin Gishu',
  'Vihiga', 'Wajir', 'West Pokot',
] as const

const STEPS = [
  { id: 1, label: 'Personal' },
  { id: 2, label: 'Agency'   },
  { id: 3, label: 'EARB'     },
  { id: 4, label: 'M-Pesa'   },
  { id: 5, label: 'Confirm'  },
] as const

const PLANS = [
  {
    id:       'starter' as const,
    name:     'Starter',
    price:    'Free',
    features: ['5 active listings', 'Basic search placement', 'Agent profile page'],
  },
  {
    id:       'growth' as const,
    name:     'Growth',
    price:    'KES 2,500/mo',
    features: ['20 active listings', 'Featured placement', 'Analytics dashboard', 'Priority support'],
    popular:  true,
  },
  {
    id:       'agency' as const,
    name:     'Agency',
    price:    'KES 6,500/mo',
    features: ['Unlimited listings', 'Top search placement', 'Team accounts (5 agents)', 'Dedicated account manager'],
  },
]

const CONSENT_TEXTS = [
  'I confirm the EARB licence details provided are accurate and will not expire within 90 days.',
  'I agree to the Nyumba.ke Agent Terms of Service and Code of Conduct.',
  'I consent to Nyumba.ke contacting me by phone or WhatsApp to verify my registration.',
  'I understand that submitting false information may result in immediate account suspension.',
]

const G  = '#265C3E'
const BD = '#E9E3DA'

export function AgentRegisterFormFull() {
  const router      = useRouter()
  const fileRef     = useRef<HTMLInputElement>(null)
  const [step, setStep]           = useState(1)
  const [loading, setLoading]     = useState(false)
  const [stepError, setStepError] = useState<string | null>(null)

  const [personal, setPersonal] = useState({ full_name: '', email: '', phone: '', whatsapp_number: '' })
  const [agency,   setAgency]   = useState({ agency_name: '', county: '', sub_county: '', bio: '' })
  const [earb,     setEarb]     = useState({ earb_license_number: '', earb_expiry_date: '', certificate: null as File | null })
  const [mpesa,    setMpesa]    = useState({ mpesa_phone: '', is_diaspora_agent: false })
  const [plan,     setPlan]     = useState<'starter' | 'growth' | 'agency'>('starter')
  const [consents, setConsents] = useState([false, false, false, false])

  const clearErr = () => setStepError(null)

  function validateStep(): string | null {
    if (step === 1) {
      if (!personal.full_name.trim()) return 'Full name is required.'
      if (!personal.email.trim())     return 'Email address is required.'
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(personal.email)) return 'Please enter a valid email address.'
      if (!personal.phone.trim())     return 'Phone number is required.'
    }
    if (step === 2) {
      if (!agency.agency_name.trim()) return 'Agency name is required.'
      if (!agency.county)             return 'Please select your primary county.'
    }
    if (step === 3) {
      if (!earb.earb_license_number.trim()) return 'EARB licence number is required.'
      if (!earb.earb_expiry_date)           return 'Licence expiry date is required.'
      if (new Date(earb.earb_expiry_date) <= new Date()) return 'Expiry date must be in the future.'
      if (!earb.certificate)                return 'Please upload your EARB certificate.'
    }
    if (step === 4) {
      if (!mpesa.mpesa_phone.trim()) return 'M-Pesa phone number is required.'
    }
    if (step === 5) {
      if (consents.some(c => !c)) return 'You must agree to all declarations before submitting.'
    }
    return null
  }

  function advance() {
    const err = validateStep()
    if (err) { setStepError(err); return }
    setStepError(null)
    setStep(s => Math.min(s + 1, 5))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function retreat() {
    setStepError(null)
    setStep(s => Math.max(s - 1, 1))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function onFileChange(e: ChangeEvent<HTMLInputElement>) {
    setEarb(v => ({ ...v, certificate: e.target.files?.[0] ?? null }))
    clearErr()
  }

  async function handleSubmit() {
    const err = validateStep()
    if (err) { setStepError(err); return }

    setLoading(true)
    setStepError(null)

    try {
      const fd = new FormData()
      fd.append('full_name',           personal.full_name)
      fd.append('email',               personal.email)
      fd.append('phone',               personal.phone)
      fd.append('whatsapp_number',     personal.whatsapp_number)
      fd.append('agency_name',         agency.agency_name)
      fd.append('county',              agency.county)
      fd.append('sub_county',          agency.sub_county)
      fd.append('bio',                 agency.bio)
      fd.append('earb_license_number', earb.earb_license_number)
      fd.append('earb_expiry_date',    earb.earb_expiry_date)
      if (earb.certificate) fd.append('certificate', earb.certificate)
      fd.append('mpesa_phone',         mpesa.mpesa_phone)
      fd.append('is_diaspora_agent',   String(mpesa.is_diaspora_agent))
      fd.append('subscription_plan',   plan)

      const res  = await fetch('/api/agents/register', { method: 'POST', body: fd })
      const json = await res.json()

      if (!res.ok) {
        setStepError(json.error ?? 'Registration failed. Please try again.')
        return
      }

      toast.success('Registration submitted!')
      router.push('/dashboard/pending')
    } catch {
      setStepError('Network error. Please check your connection and try again.')
    } finally {
      setLoading(false)
    }
  }

  const inputCls = [
    'w-full rounded-xl border px-4 py-3 text-sm bg-white transition-colors',
    'focus:outline-none focus:ring-2 focus:ring-[#265C3E]/20 focus:border-[#265C3E]',
  ].join(' ')

  const labelCls = 'block text-sm font-medium mb-1.5'

  const minExpiry = new Date().toISOString().split('T')[0]

  return (
    <div>
      {/* ── Step indicator ── */}
      <div className="flex items-center mb-8">
        {STEPS.map((s, i) => (
          <div key={s.id} className="flex items-center flex-1 last:flex-none">
            <div className="flex flex-col items-center">
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold transition-colors"
                style={{
                  background: step > s.id ? G : step === s.id ? G : BD,
                  color:      step >= s.id ? 'white' : '#9CA3AF',
                }}
              >
                {step > s.id ? <Check className="h-4 w-4" /> : s.id}
              </div>
              <span
                className="mt-1 text-xs hidden sm:block whitespace-nowrap"
                style={{ color: step >= s.id ? G : '#9CA3AF', fontWeight: step === s.id ? 600 : 400 }}
              >
                {s.label}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              <div
                className="flex-1 h-px mx-2 mb-5 transition-colors"
                style={{ background: step > s.id ? G : BD }}
              />
            )}
          </div>
        ))}
      </div>

      {/* ── Step 1: Personal ── */}
      {step === 1 && (
        <div className="space-y-5">
          <div>
            <h2 className="font-display font-bold text-xl" style={{ color: '#1C1917' }}>Personal Details</h2>
            <p className="text-sm mt-0.5" style={{ color: '#78716C' }}>Your contact information as it will appear on your agent profile.</p>
          </div>

          <div>
            <label className={labelCls} htmlFor="full_name">Full Name *</label>
            <input
              id="full_name" type="text" value={personal.full_name}
              onChange={e => { setPersonal(v => ({ ...v, full_name: e.target.value })); clearErr() }}
              placeholder="e.g. Jane Muthoni"
              className={inputCls} style={{ borderColor: BD }}
            />
          </div>

          <div>
            <label className={labelCls} htmlFor="email">Email Address *</label>
            <input
              id="email" type="email" value={personal.email}
              onChange={e => { setPersonal(v => ({ ...v, email: e.target.value })); clearErr() }}
              placeholder="you@example.com"
              className={inputCls} style={{ borderColor: BD }}
            />
          </div>

          <div>
            <label className={labelCls} htmlFor="phone">Phone Number *</label>
            <input
              id="phone" type="tel" value={personal.phone}
              onChange={e => { setPersonal(v => ({ ...v, phone: e.target.value })); clearErr() }}
              placeholder="0712 345 678"
              className={inputCls} style={{ borderColor: BD }}
            />
            <p className="mt-1 text-xs" style={{ color: '#9CA3AF' }}>Visible to property enquirers.</p>
          </div>

          <div>
            <label className={labelCls} htmlFor="whatsapp">WhatsApp Number <span style={{ color: '#9CA3AF' }}>(optional)</span></label>
            <input
              id="whatsapp" type="tel" value={personal.whatsapp_number}
              onChange={e => { setPersonal(v => ({ ...v, whatsapp_number: e.target.value })); clearErr() }}
              placeholder="Leave blank if same as phone"
              className={inputCls} style={{ borderColor: BD }}
            />
          </div>
        </div>
      )}

      {/* ── Step 2: Agency ── */}
      {step === 2 && (
        <div className="space-y-5">
          <div>
            <h2 className="font-display font-bold text-xl" style={{ color: '#1C1917' }}>Agency Details</h2>
            <p className="text-sm mt-0.5" style={{ color: '#78716C' }}>Information about your agency or brokerage.</p>
          </div>

          <div>
            <label className={labelCls} htmlFor="agency_name">Agency / Company Name *</label>
            <input
              id="agency_name" type="text" value={agency.agency_name}
              onChange={e => { setAgency(v => ({ ...v, agency_name: e.target.value })); clearErr() }}
              placeholder="e.g. Apex Properties Ltd"
              maxLength={200}
              className={inputCls} style={{ borderColor: BD }}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls} htmlFor="county">Primary County *</label>
              <select
                id="county" value={agency.county}
                onChange={e => { setAgency(v => ({ ...v, county: e.target.value })); clearErr() }}
                className={inputCls} style={{ borderColor: BD }}
              >
                <option value="">Select county…</option>
                {KENYA_COUNTIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls} htmlFor="sub_county">Sub-County <span style={{ color: '#9CA3AF' }}>(optional)</span></label>
              <input
                id="sub_county" type="text" value={agency.sub_county}
                onChange={e => { setAgency(v => ({ ...v, sub_county: e.target.value })); clearErr() }}
                placeholder="e.g. Westlands"
                className={inputCls} style={{ borderColor: BD }}
              />
            </div>
          </div>

          <div>
            <label className={labelCls} htmlFor="bio">Bio <span style={{ color: '#9CA3AF' }}>(optional)</span></label>
            <textarea
              id="bio" value={agency.bio}
              onChange={e => { setAgency(v => ({ ...v, bio: e.target.value })); clearErr() }}
              placeholder="Describe your experience and the areas you specialise in…"
              rows={4} maxLength={500}
              className={inputCls + ' resize-none'} style={{ borderColor: BD }}
            />
            <p className="mt-1 text-xs text-right" style={{ color: '#9CA3AF' }}>{agency.bio.length}/500</p>
          </div>
        </div>
      )}

      {/* ── Step 3: EARB ── */}
      {step === 3 && (
        <div className="space-y-5">
          <div>
            <h2 className="font-display font-bold text-xl" style={{ color: '#1C1917' }}>EARB Licence</h2>
            <p className="text-sm mt-0.5" style={{ color: '#78716C' }}>Your Estate Agents Registration Board credentials.</p>
          </div>

          <div>
            <label className={labelCls} htmlFor="earb_no">EARB Licence Number *</label>
            <input
              id="earb_no" type="text" value={earb.earb_license_number}
              onChange={e => { setEarb(v => ({ ...v, earb_license_number: e.target.value })); clearErr() }}
              placeholder="e.g. EARB/2024/001234"
              maxLength={50}
              className={inputCls} style={{ borderColor: BD }}
            />
          </div>

          <div>
            <label className={labelCls} htmlFor="earb_expiry">Licence Expiry Date *</label>
            <input
              id="earb_expiry" type="date" value={earb.earb_expiry_date}
              min={minExpiry}
              onChange={e => { setEarb(v => ({ ...v, earb_expiry_date: e.target.value })); clearErr() }}
              className={inputCls} style={{ borderColor: BD }}
            />
          </div>

          <div>
            <label className={labelCls}>Certificate *</label>
            <input
              ref={fileRef}
              id="certificate"
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              onChange={onFileChange}
              className="sr-only"
            />
            <label
              htmlFor="certificate"
              className="flex items-center gap-3 rounded-xl border-2 border-dashed px-4 py-5 cursor-pointer transition-colors hover:bg-[#F0F7F3]"
              style={{ borderColor: earb.certificate ? G : BD }}
            >
              {earb.certificate ? (
                <>
                  <Paperclip className="h-5 w-5 shrink-0" style={{ color: G }} />
                  <div>
                    <p className="text-sm font-medium" style={{ color: '#1C1917' }}>{earb.certificate.name}</p>
                    <p className="text-xs mt-0.5" style={{ color: '#78716C' }}>
                      {(earb.certificate.size / 1024).toFixed(0)} KB · Click to change
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <Upload className="h-5 w-5 shrink-0" style={{ color: '#9CA3AF' }} />
                  <div>
                    <p className="text-sm font-medium" style={{ color: '#1C1917' }}>Upload certificate</p>
                    <p className="text-xs mt-0.5" style={{ color: '#78716C' }}>JPG, PNG or PDF · Max 10 MB</p>
                  </div>
                </>
              )}
            </label>
          </div>
        </div>
      )}

      {/* ── Step 4: M-Pesa ── */}
      {step === 4 && (
        <div className="space-y-5">
          <div>
            <h2 className="font-display font-bold text-xl" style={{ color: '#1C1917' }}>M-Pesa & Preferences</h2>
            <p className="text-sm mt-0.5" style={{ color: '#78716C' }}>Payment details and account preferences.</p>
          </div>

          <div>
            <label className={labelCls} htmlFor="mpesa_phone">M-Pesa Phone Number *</label>
            <input
              id="mpesa_phone" type="tel" value={mpesa.mpesa_phone}
              onChange={e => { setMpesa(v => ({ ...v, mpesa_phone: e.target.value })); clearErr() }}
              placeholder="e.g. 0712 345 678"
              maxLength={15}
              className={inputCls} style={{ borderColor: BD }}
            />
            <p className="mt-1 text-xs" style={{ color: '#9CA3AF' }}>Used for receiving commission payouts via M-Pesa.</p>
          </div>

          <div
            className="flex items-center justify-between rounded-xl border p-4"
            style={{ borderColor: BD, background: '#FAFAF7' }}
          >
            <div>
              <p className="text-sm font-medium" style={{ color: '#1C1917' }}>Diaspora Agent</p>
              <p className="text-xs mt-0.5" style={{ color: '#78716C' }}>I operate primarily from outside Kenya.</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={mpesa.is_diaspora_agent}
              onClick={() => { setMpesa(v => ({ ...v, is_diaspora_agent: !v.is_diaspora_agent })); clearErr() }}
              className="relative h-6 w-12 rounded-full transition-colors"
              style={{ background: mpesa.is_diaspora_agent ? G : '#D1D5DB' }}
            >
              <span
                className="absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all duration-200"
                style={{ left: mpesa.is_diaspora_agent ? '26px' : '2px' }}
              />
            </button>
          </div>
        </div>
      )}

      {/* ── Step 5: Plan + Consent ── */}
      {step === 5 && (
        <div className="space-y-5">
          <div>
            <h2 className="font-display font-bold text-xl" style={{ color: '#1C1917' }}>Choose Your Plan</h2>
            <p className="text-sm mt-0.5" style={{ color: '#78716C' }}>You can upgrade at any time from your dashboard.</p>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            {PLANS.map(p => (
              <button
                key={p.id}
                type="button"
                onClick={() => { setPlan(p.id); clearErr() }}
                className="relative rounded-xl border-2 p-4 text-left transition-all"
                style={{
                  borderColor: plan === p.id ? G : BD,
                  background:  plan === p.id ? '#F0F7F3' : 'white',
                }}
              >
                {p.popular && (
                  <span
                    className="absolute -top-2.5 left-1/2 -translate-x-1/2 rounded-full px-2.5 py-0.5 text-xs font-semibold text-white"
                    style={{ background: G }}
                  >
                    Popular
                  </span>
                )}
                <p className="text-sm font-semibold" style={{ color: '#1C1917' }}>{p.name}</p>
                <p className="text-sm font-bold mt-0.5" style={{ color: G }}>{p.price}</p>
                <ul className="mt-3 space-y-1.5">
                  {p.features.map(f => (
                    <li key={f} className="flex items-start gap-1.5 text-xs" style={{ color: '#78716C' }}>
                      <Check className="h-3 w-3 mt-0.5 shrink-0" style={{ color: G }} /> {f}
                    </li>
                  ))}
                </ul>
                {plan === p.id && (
                  <div className="mt-3 flex items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-semibold text-white" style={{ background: G }}>
                    <Check className="h-3 w-3" /> Selected
                  </div>
                )}
              </button>
            ))}
          </div>

          {/* Consent checkboxes */}
          <div className="space-y-3 border-t pt-5" style={{ borderColor: BD }}>
            <p className="text-sm font-semibold" style={{ color: '#1C1917' }}>Declarations *</p>
            {CONSENT_TEXTS.map((text, i) => (
              <label key={i} className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={consents[i]}
                  onChange={e => {
                    const next = [...consents]
                    next[i] = e.target.checked
                    setConsents(next)
                    clearErr()
                  }}
                />
                <span
                  className="mt-0.5 h-5 w-5 shrink-0 rounded border-2 flex items-center justify-center transition-colors"
                  style={{
                    borderColor: consents[i] ? G : BD,
                    background:  consents[i] ? G : 'white',
                  }}
                >
                  {consents[i] && <Check className="h-3 w-3 text-white" />}
                </span>
                <span className="text-sm leading-relaxed" style={{ color: '#4C4540' }}>{text}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* ── Error banner ── */}
      {stepError && (
        <div
          role="alert"
          className="mt-5 rounded-xl border px-4 py-3 text-sm"
          style={{ borderColor: '#FECACA', background: '#FEF2F2', color: '#B91C1C' }}
        >
          {stepError}
        </div>
      )}

      {/* ── Navigation ── */}
      <div className="mt-7 flex items-center justify-between">
        {step > 1 ? (
          <button
            type="button"
            onClick={retreat}
            className="flex items-center gap-2 rounded-xl border px-5 py-2.5 text-sm font-semibold transition-colors hover:bg-gray-50"
            style={{ borderColor: BD, color: '#78716C' }}
          >
            <ChevronLeft className="h-4 w-4" /> Back
          </button>
        ) : <div />}

        {step < 5 ? (
          <button
            type="button"
            onClick={advance}
            className="flex items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
            style={{ background: G }}
          >
            Continue <ChevronRight className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={handleSubmit}
            disabled={loading}
            className="flex items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
            style={{ background: G }}
          >
            {loading ? (
              <>
                <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                </svg>
                Submitting…
              </>
            ) : (
              <>Submit Registration <ChevronRight className="h-4 w-4" /></>
            )}
          </button>
        )}
      </div>
    </div>
  )
}
