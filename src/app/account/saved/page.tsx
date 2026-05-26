import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Heart, ArrowLeft } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { PropertyCard } from '@/components/property/PropertyCard'
import type { Metadata } from 'next'
import type { Property } from '@/lib/types'

export const metadata: Metadata = { title: 'Saved Properties' }

const PROPERTY_SELECT = `
  id,
  title,
  listing_type,
  property_type,
  status,
  price_kes,
  rent_per_month_kes,
  rent_advance_months,
  deposit_amount_kes,
  county,
  sub_county,
  estate_name,
  bedrooms,
  bathrooms,
  house_size_sqm,
  is_featured,
  ardhisasa_verified,
  created_at,
  property_images (
    id,
    url,
    thumbnail_url,
    is_primary,
    sort_order
  ),
  agents (
    id,
    agency_name,
    verified,
    rating
  )
`

export default async function SavedPropertiesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login?next=/account/saved')

  const { data: rows, error } = await supabase
    .from('saved_properties')
    .select(`saved_at:created_at, properties (${PROPERTY_SELECT})`)
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  const properties: Property[] = (rows ?? [])
    .map(r => r.properties as unknown as Property)
    .filter(Boolean)

  return (
    <div className="container-page py-10">
      {/* Header */}
      <div className="mb-8">
        <Link
          href="/account"
          className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 mb-4"
        >
          <ArrowLeft className="h-4 w-4" />
          Account settings
        </Link>
        <h1 className="section-heading">Saved Properties</h1>
        <p className="mt-1 text-sm text-gray-500">
          {properties.length === 0
            ? 'No saved properties yet.'
            : `${properties.length} saved propert${properties.length === 1 ? 'y' : 'ies'}`}
        </p>
      </div>

      {/* Empty state */}
      {properties.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-gray-50 py-20 text-center">
          <Heart className="h-10 w-10 text-gray-300 mb-4" />
          <p className="text-base font-medium text-gray-700">No saved properties</p>
          <p className="mt-1 text-sm text-gray-500">
            Tap the heart on any listing to save it here.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex items-center rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-700 transition"
          >
            Browse listings
          </Link>
        </div>
      )}

      {/* Grid */}
      {properties.length > 0 && (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {properties.map(p => (
            <PropertyCard key={p.id} property={p} saved={true} />
          ))}
        </div>
      )}

      {error && (
        <p className="mt-4 text-sm text-red-600">
          Failed to load saved properties: {error.message}
        </p>
      )}
    </div>
  )
}
