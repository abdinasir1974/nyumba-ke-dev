'use client'

import { useState } from 'react'
import Link from 'next/link'
import { PropertyCard } from '@/components/property/PropertyCard'
import type { Property } from '@/lib/types'

interface Props {
  saleProperties: Property[]
  rentProperties: Property[]
}

export function PropertyTabs({ saleProperties, rentProperties }: Props) {
  const [tab, setTab] = useState<'sale' | 'rent'>('sale')
  const properties = tab === 'sale' ? saleProperties : rentProperties
  const emptyHref  = tab === 'sale' ? '/buy' : '/rent'

  return (
    <div>
      <div className="flex gap-2 mb-6">
        {(['sale', 'rent'] as const).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className="px-5 py-2 rounded-full text-sm font-semibold border transition-colors"
            style={{
              background:  tab === t ? '#265C3E' : 'transparent',
              color:       tab === t ? '#fff'    : '#78716C',
              borderColor: tab === t ? '#265C3E' : '#E9E3DA',
            }}
          >
            {t === 'sale' ? 'Buy' : 'Rent'}
          </button>
        ))}
      </div>

      {properties.length > 0 ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '14px' }}>
          {properties.map(p => (
            <PropertyCard key={p.id} property={p} imageHeight={188} />
          ))}
        </div>
      ) : (
        <div
          className="rounded-2xl border py-16 text-center"
          style={{ borderColor: '#E9E3DA' }}
        >
          <p className="text-sm" style={{ color: '#78716C' }}>
            No {tab === 'sale' ? 'sale' : 'rental'} listings yet — check back soon.
          </p>
          <Link
            href={emptyHref}
            className="mt-4 inline-block text-sm font-semibold hover:underline"
            style={{ color: '#265C3E' }}
          >
            Browse all {tab === 'sale' ? 'listings' : 'rentals'} →
          </Link>
        </div>
      )}
    </div>
  )
}
