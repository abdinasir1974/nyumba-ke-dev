'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/Button'
import { ImageUpload } from '@/components/ui/ImageUpload'
import { createClient } from '@/lib/supabase/client'
import toast from 'react-hot-toast'
import type { PropertyType, ListingType } from '@/lib/types'

const PROPERTY_TYPES: PropertyType[] = [
  'apartment', 'house', 'villa', 'maisonette', 'bungalow',
  'bedsitter', 'studio', 'townhouse', 'penthouse', 'commercial', 'land', 'office',
]

export default function NewListingPage() {
  const router  = useRouter()
  const [step, setStep]     = useState(1)
  const [loading, setLoading] = useState(false)
  const [userId, setUserId]   = useState<string | null>(null)
  const [images, setImages]   = useState<string[]>([])

  useEffect(() => {
    createClient().auth.getUser().then(({ data }) => setUserId(data.user?.id ?? null))
  }, [])

  const [form, setForm] = useState({
    title:          '',
    description:    '',
    property_type:  'apartment' as PropertyType,
    listing_type:   'sale' as ListingType,
    price_kes:      '',
    bedrooms:       '',
    bathrooms:      '',
    house_size_sqm: '',
    estate_name:    '',
    county:         'Nairobi',
    address:        '',
    nearest_landmark: '',
    latitude:       '',
    longitude:      '',
    is_furnished:   false,
    title_deed_type: '',
    car_spaces:     '0',
  })

  function set(key: string, value: unknown) {
    setForm(f => ({ ...f, [key]: value }))
  }

  async function handleSubmit() {
    if (!form.title || !form.price_kes) {
      toast.error('Title and price are required')
      return
    }

    setLoading(true)
    const supabase = createClient()

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      toast.error('You must be signed in to create a listing')
      setLoading(false)
      return
    }

    // Link to the agent record if this user is a registered agent
    const { data: agent } = await supabase
      .from('agents')
      .select('id')
      .eq('user_id', user.id)
      .maybeSingle()

    const price = parseInt(form.price_kes)

    const payload = {
      owner_id:          user.id,
      agent_id:          agent?.id ?? null,
      status:            'pending',
      title:             form.title,
      description:       form.description || null,
      property_type:     form.property_type,
      listing_type:      form.listing_type,
      price,
      price_kes:         form.listing_type === 'sale' ? price : null,
      rent_per_month_kes:form.listing_type !== 'sale' ? price : null,
      bedrooms:          form.bedrooms       ? parseInt(form.bedrooms)       : null,
      bathrooms:         form.bathrooms      ? parseInt(form.bathrooms)      : null,
      house_size_sqm:    form.house_size_sqm ? parseFloat(form.house_size_sqm) : null,
      estate_name:       form.estate_name    || null,
      county:            form.county         || null,
      address:           form.address        || null,
      nearest_landmark:  form.nearest_landmark || null,
      latitude:          form.latitude       ? parseFloat(form.latitude)    : null,
      longitude:         form.longitude      ? parseFloat(form.longitude)   : null,
      is_furnished:      form.is_furnished,
      title_deed_type:   form.title_deed_type || null,
      car_spaces:        parseInt(form.car_spaces),
      cover_image_url:   images[0] ?? null,
      images,
    }

    const { error } = await supabase.from('properties').insert(payload)

    if (error) {
      toast.error(error.message)
      setLoading(false)
      return
    }

    toast.success('Listing submitted for review!')
    router.push('/dashboard/listings')
  }

  const inputCls = 'w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm focus:border-brand-500 focus:outline-none'
  const labelCls = 'block text-sm font-medium text-gray-700 mb-1'

  return (
    <div className="max-w-2xl">
      <h1 className="section-heading mb-1">Add New Listing</h1>
      <p className="text-sm text-gray-500 mb-8">Step {step} of 4</p>

      {/* Progress */}
      <div className="mb-8 flex gap-2">
        {[1, 2, 3, 4].map(s => (
          <div key={s} className={`h-1.5 flex-1 rounded-full ${s <= step ? 'bg-brand-600' : 'bg-gray-200'}`} />
        ))}
      </div>

      {/* Step 1: Basic Info */}
      {step === 1 && (
        <div className="space-y-5">
          <h2 className="text-base font-semibold text-gray-900">Basic Information</h2>

          <div>
            <label className={labelCls}>Property Type</label>
            <select value={form.property_type} onChange={e => set('property_type', e.target.value)} className={inputCls}>
              {PROPERTY_TYPES.map(t => <option key={t} value={t} className="capitalize">{t}</option>)}
            </select>
          </div>

          <div>
            <label className={labelCls}>Listing Type</label>
            <div className="grid grid-cols-3 gap-2">
              {(['sale', 'rent', 'short_let'] as const).map(t => (
                <button
                  key={t}
                  type="button"
                  onClick={() => set('listing_type', t)}
                  className={`rounded-lg border py-2.5 text-sm font-medium capitalize transition-colors ${
                    form.listing_type === t ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-gray-200 text-gray-600 hover:border-gray-400'
                  }`}
                >
                  {t === 'short_let' ? 'Short Let' : t === 'sale' ? 'For Sale' : 'To Rent'}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className={labelCls}>Title *</label>
            <input type="text" value={form.title} onChange={e => set('title', e.target.value)} placeholder="e.g. Spacious 3 Bed Apartment in Kilimani" className={inputCls} />
          </div>

          <div>
            <label className={labelCls}>Description</label>
            <textarea rows={5} value={form.description} onChange={e => set('description', e.target.value)} placeholder="Describe the property, key features, nearby amenities..." className={inputCls + ' resize-none'} />
          </div>

          <div>
            <label className={labelCls}>
              {form.listing_type === 'sale' ? 'Sale Price (KES) *' : 'Monthly Rent (KES) *'}
            </label>
            <input type="number" value={form.price_kes} onChange={e => set('price_kes', e.target.value)} placeholder="5000000" className={inputCls} />
          </div>
        </div>
      )}

      {/* Step 2: Details */}
      {step === 2 && (
        <div className="space-y-5">
          <h2 className="text-base font-semibold text-gray-900">Property Details</h2>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className={labelCls}>Bedrooms</label>
              <input type="number" min="0" value={form.bedrooms} onChange={e => set('bedrooms', e.target.value)} placeholder="3" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Bathrooms</label>
              <input type="number" min="0" value={form.bathrooms} onChange={e => set('bathrooms', e.target.value)} placeholder="2" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Size (m²)</label>
              <input type="number" value={form.house_size_sqm} onChange={e => set('house_size_sqm', e.target.value)} placeholder="120" className={inputCls} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-end pb-2.5">
              <label className="flex items-center gap-2 cursor-pointer text-sm text-gray-600">
                <input type="checkbox" checked={form.is_furnished} onChange={e => set('is_furnished', e.target.checked)} className="h-4 w-4 rounded" />
                Furnished
              </label>
            </div>
            <div>
              <label className={labelCls}>Car Spaces</label>
              <input type="number" min="0" value={form.car_spaces} onChange={e => set('car_spaces', e.target.value)} className={inputCls} />
            </div>
          </div>

          {form.listing_type === 'sale' && (
            <div>
              <label className={labelCls}>Title Deed Type</label>
              <input type="text" value={form.title_deed_type} onChange={e => set('title_deed_type', e.target.value)} placeholder="e.g. IR, CR, LR, GR" className={inputCls} />
              <p className="mt-1 text-xs text-gray-400">Required for sale listings. Title deeds will be verified via Ardhisasa.</p>
            </div>
          )}
        </div>
      )}

      {/* Step 3: Location */}
      {step === 3 && (
        <div className="space-y-5">
          <h2 className="text-base font-semibold text-gray-900">Location</h2>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>County</label>
              <input type="text" value={form.county} onChange={e => set('county', e.target.value)} placeholder="e.g. Nairobi" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Estate / Neighbourhood</label>
              <input type="text" value={form.estate_name} onChange={e => set('estate_name', e.target.value)} placeholder="e.g. Kilimani" className={inputCls} />
            </div>
          </div>

          <div>
            <label className={labelCls}>Street Address</label>
            <input type="text" value={form.address} onChange={e => set('address', e.target.value)} placeholder="e.g. Ngong Road, off Valley Arcade" className={inputCls} />
          </div>

          <div>
            <label className={labelCls}>Nearest Landmark</label>
            <input type="text" value={form.nearest_landmark} onChange={e => set('nearest_landmark', e.target.value)} placeholder="e.g. Next to Junction Mall" className={inputCls} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Latitude (optional)</label>
              <input type="number" step="any" value={form.latitude} onChange={e => set('latitude', e.target.value)} placeholder="-1.286389" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Longitude (optional)</label>
              <input type="number" step="any" value={form.longitude} onChange={e => set('longitude', e.target.value)} placeholder="36.817223" className={inputCls} />
            </div>
          </div>
          <p className="text-xs text-gray-400">
            Tip: Copy lat/lng from Google Maps by right-clicking your location.
          </p>
        </div>
      )}

      {/* Step 4: Photos */}
      {step === 4 && (
        <div className="space-y-5">
          <h2 className="text-base font-semibold text-gray-900">Photos</h2>
          {userId ? (
            <ImageUpload value={images} onChange={setImages} userId={userId} />
          ) : (
            <p className="text-sm text-gray-500">You must be signed in to upload photos.</p>
          )}
        </div>
      )}

      {/* Navigation */}
      <div className="mt-8 flex gap-3">
        {step > 1 && (
          <Button variant="outline" onClick={() => setStep(s => s - 1)}>
            Back
          </Button>
        )}
        {step < 4 ? (
          <Button onClick={() => setStep(s => s + 1)} className="flex-1 sm:flex-none">
            Continue
          </Button>
        ) : (
          <Button onClick={handleSubmit} loading={loading} className="flex-1 sm:flex-none">
            Publish Listing
          </Button>
        )}
      </div>
    </div>
  )
}
