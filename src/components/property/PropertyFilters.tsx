'use client'

import { useState } from 'react'
import { SlidersHorizontal, ChevronDown } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/utils'
import { PROPERTY_TYPE_LABELS, RENT_PRICE_RANGES, SALE_PRICE_RANGES } from '@/lib/constants/kenya'
import type { PropertyFilters as Filters, ListingType, PropertyType } from '@/lib/types'

interface PropertyFiltersProps {
  listingType: ListingType
  filters: Filters
  onChange: (filters: Filters) => void
  totalCount?: number
}

export function PropertyFilters({ listingType, filters, onChange, totalCount }: PropertyFiltersProps) {
  const [expanded, setExpanded] = useState(false)
  const priceRanges = listingType === 'rent' ? RENT_PRICE_RANGES : SALE_PRICE_RANGES

  const propertyTypes = Object.entries(PROPERTY_TYPE_LABELS).map(([value, labels]) => ({
    value: value as PropertyType,
    label: labels.en,
  }))

  function toggle(key: keyof Filters, value: unknown) {
    if (key === 'property_type') {
      const current = (filters.property_type as PropertyType[] | undefined) ?? []
      const next = current.includes(value as PropertyType)
        ? current.filter(t => t !== value)
        : [...current, value as PropertyType]
      onChange({ ...filters, property_type: next.length ? next : undefined })
      return
    }
    onChange({ ...filters, [key]: value })
  }

  function clearAll() {
    onChange({ listing_type: listingType })
  }

  const hasActiveFilters = Object.keys(filters).filter(k => k !== 'listing_type').length > 0

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-gray-500" />
          <span className="text-sm font-medium text-gray-700">Filters</span>
          {totalCount !== undefined && (
            <span className="text-sm text-gray-400">· {totalCount?.toLocaleString() ?? '—'} results</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {hasActiveFilters && (
            <button onClick={clearAll} className="text-xs text-brand-600 hover:underline">Clear all</button>
          )}
          <button
            onClick={() => setExpanded(v => !v)}
            className="flex items-center gap-1 text-sm text-gray-600"
          >
            {expanded ? 'Less' : 'More'}
            <ChevronDown className={cn('h-4 w-4 transition-transform', expanded && 'rotate-180')} />
          </button>
        </div>
      </div>

      {/* Quick filters */}
      <div className="mt-3 flex flex-wrap gap-2">
        {/* Verified title deed — sale only */}
        {listingType === 'sale' && (
          <button
            onClick={() => toggle('ardhisasa_verified', filters.ardhisasa_verified ? undefined : true)}
            className={cn(
              'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
              filters.ardhisasa_verified
                ? 'border-forest-500 bg-forest-50 text-forest-700'
                : 'border-gray-200 text-gray-600 hover:border-gray-400'
            )}
            title="Show only properties with verified title deeds on Ardhisasa"
          >
            ✓ Verified Title Deed
          </button>
        )}
        {/* Bedrooms */}
        {[1, 2, 3, 4, 5].map(n => (
          <button
            key={n}
            onClick={() => toggle('min_bedrooms', filters.min_bedrooms === n ? undefined : n)}
            className={cn(
              'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
              filters.min_bedrooms === n
                ? 'border-brand-500 bg-brand-50 text-brand-700'
                : 'border-gray-200 text-gray-600 hover:border-gray-400'
            )}
          >
            {n}+ Beds
          </button>
        ))}
      </div>

      {/* Price ranges */}
      <div className="mt-2 flex flex-wrap gap-2">
        {priceRanges.map(range => {
          const active = filters.min_price === range.min && filters.max_price === (range.max === Infinity ? undefined : range.max)
          return (
            <button
              key={range.label}
              onClick={() => {
                if (active) {
                  onChange({ ...filters, min_price: undefined, max_price: undefined })
                } else {
                  onChange({ ...filters, min_price: range.min, max_price: range.max === Infinity ? undefined : range.max })
                }
              }}
              className={cn(
                'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                active
                  ? 'border-brand-500 bg-brand-50 text-brand-700'
                  : 'border-gray-200 text-gray-600 hover:border-gray-400'
              )}
            >
              {range.label}
            </button>
          )
        })}
      </div>

      {/* Expanded filters */}
      {expanded && (
        <div className="mt-4 space-y-4 border-t border-gray-100 pt-4">
          {/* Property type */}
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">Property Type</p>
            <div className="flex flex-wrap gap-2">
              {propertyTypes.map(pt => {
                const selected = filters.property_type?.includes(pt.value)
                return (
                  <button
                    key={pt.value}
                    onClick={() => toggle('property_type', pt.value)}
                    className={cn(
                      'rounded-lg border px-3 py-1.5 text-xs font-medium capitalize transition-colors',
                      selected
                        ? 'border-brand-500 bg-brand-50 text-brand-700'
                        : 'border-gray-200 text-gray-600 hover:border-gray-400'
                    )}
                  >
                    {pt.label}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Furnishing */}
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">Furnishing</p>
            <div className="flex gap-2">
              {(['furnished', 'semi-furnished', 'unfurnished'] as const).map(f => (
                <button
                  key={f}
                  onClick={() => toggle('furnishing', filters.furnishing === f ? undefined : f)}
                  className={cn(
                    'rounded-lg border px-3 py-1.5 text-xs font-medium capitalize transition-colors',
                    filters.furnishing === f
                      ? 'border-brand-500 bg-brand-50 text-brand-700'
                      : 'border-gray-200 text-gray-600 hover:border-gray-400'
                  )}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          {/* Sort */}
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">Sort By</p>
            <select
              value={filters.sort ?? 'newest'}
              onChange={e => toggle('sort', e.target.value)}
              className="rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-700 focus:border-brand-500 focus:outline-none"
            >
              <option value="newest">Newest First</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="most_viewed">Most Viewed</option>
            </select>
          </div>

          <Button variant="outline" size="sm" onClick={clearAll} disabled={!hasActiveFilters}>
            Reset Filters
          </Button>
        </div>
      )}
    </div>
  )
}
