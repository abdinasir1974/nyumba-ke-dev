'use client'

import { Suspense, useState, useEffect, useCallback } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { LayoutGrid, Map as MapIcon, Loader2, AlertCircle } from 'lucide-react'
import { PropertyCard } from '@/components/property/PropertyCard'
import { PropertyFilters } from '@/components/property/PropertyFilters'
import { AISearch } from '@/components/search/AISearch'
import dynamic from 'next/dynamic'
import { cn } from '@/lib/utils'
import type { Property, PropertyFilters as Filters, PaginatedResponse } from '@/lib/types'

const MapView = dynamic(() => import('@/components/map/MapView').then(m => m.MapView), {
  ssr: false,
  loading: () => <div className="h-[500px] animate-pulse rounded-2xl bg-gray-200" />,
})

function BuyPageInner() {
  const searchParams = useSearchParams()
  const router       = useRouter()

  const [view, setView]         = useState<'grid' | 'map'>('grid')
  const [loading, setLoading]   = useState(true)
  const [result, setResult]     = useState<PaginatedResponse<Property> | null>(null)
  const [fetchError, setFetchError] = useState<string | null>(null)
  const [aiNote, setAiNote]     = useState<string | null>(null)

  const [filters, setFilters] = useState<Filters>({
    listing_type:  'sale',
    min_bedrooms:  searchParams.get('min_bedrooms') ? Number(searchParams.get('min_bedrooms')) : undefined,
    neighborhood:  searchParams.get('neighborhood') ?? undefined,
    min_price:     searchParams.get('min_price') ? Number(searchParams.get('min_price')) : undefined,
    max_price:     searchParams.get('max_price') ? Number(searchParams.get('max_price')) : undefined,
    property_type: searchParams.getAll('property_type').length ? searchParams.getAll('property_type') as Filters['property_type'] : undefined,
    featured:      searchParams.get('featured') === 'true' || undefined,
  })

  const fetchProperties = useCallback(async (f: Filters) => {
    setLoading(true)
    setFetchError(null)

    const params = new URLSearchParams()
    params.set('listing_type', f.listing_type ?? 'sale')
    if (f.min_bedrooms)  params.set('min_bedrooms', String(f.min_bedrooms))
    if (f.neighborhood)  params.set('neighborhood',  f.neighborhood)
    if (f.min_price)     params.set('min_price',     String(f.min_price))
    if (f.max_price)     params.set('max_price',     String(f.max_price))
    if (f.furnishing)    params.set('furnishing',    f.furnishing)
    if (f.featured)              params.set('featured',           'true')
    if (f.ardhisasa_verified)   params.set('ardhisasa_verified', 'true')
    if (f.sort)                 params.set('sort',               f.sort)
    f.property_type?.forEach(t => params.append('property_type', t))

    try {
      const res  = await fetch(`/api/properties?${params}`)
      const data = await res.json()

      if (!res.ok) {
        const msg = data?.error ?? `Server error ${res.status}`
        console.error('[BuyPage] API error:', msg)
        setFetchError(msg)
        setResult(null)
        return
      }

      console.log('[BuyPage] loaded:', data?.count, 'properties')
      setResult(data)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to load properties'
      console.error('[BuyPage] fetch error:', err)
      setFetchError(msg)
      setResult(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchProperties(filters) }, [filters, fetchProperties])

  function handleAIResult(newFilters: Filters, explanation: string) {
    setFilters({ ...newFilters, listing_type: 'sale' })
    setAiNote(explanation)
  }

  return (
    <div className="container-page py-8">
      <div className="mb-6">
        <h1 className="section-heading">Properties for Sale in Kenya</h1>
        <p className="mt-1 text-sm text-gray-500">
          {result ? `${result.count?.toLocaleString() ?? '—'} properties found` : 'Searching...'}
        </p>
      </div>

      {/* AI Search */}
      <div className="mb-6">
        <AISearch onResult={handleAIResult} placeholder="e.g. 3 bed house in Karen under KES 20M..." />
        {aiNote && (
          <p className="mt-2 text-sm text-forest-700 bg-forest-50 rounded-lg px-3 py-2">
            AI: {aiNote}
          </p>
        )}
      </div>

      <div className="flex gap-6">
        {/* Filters sidebar */}
        <aside className="hidden w-72 shrink-0 lg:block">
          <PropertyFilters
            listingType="sale"
            filters={filters}
            onChange={setFilters}
            totalCount={result?.count}
          />
        </aside>

        {/* Results */}
        <div className="flex-1 min-w-0">
          {/* View toggle */}
          <div className="mb-4 flex items-center justify-between">
            <span className="text-sm text-gray-500">
              {loading ? <Loader2 className="h-4 w-4 animate-spin inline" /> : `${result?.count ?? 0} results`}
            </span>
            <div className="flex rounded-lg border border-gray-200 p-0.5">
              <button onClick={() => setView('grid')} className={cn('rounded-md p-1.5', view === 'grid' ? 'bg-brand-600 text-white' : 'text-gray-500')}>
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button onClick={() => setView('map')} className={cn('rounded-md p-1.5', view === 'map' ? 'bg-brand-600 text-white' : 'text-gray-500')}>
                <MapIcon className="h-4 w-4" />
              </button>
            </div>
          </div>

          {view === 'map' ? (
            <MapView properties={result?.data ?? []} height="600px" />
          ) : loading ? (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-80 animate-pulse rounded-2xl bg-gray-200" />
              ))}
            </div>
          ) : fetchError ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-red-200 bg-red-50 py-16 text-center">
              <AlertCircle className="h-8 w-8 text-red-400 mb-3" />
              <p className="font-medium text-red-700">Could not load properties</p>
              <p className="mt-1 text-sm text-red-500">{fetchError}</p>
              <button
                onClick={() => fetchProperties(filters)}
                className="mt-4 text-sm text-brand-600 hover:underline"
              >
                Try again
              </button>
            </div>
          ) : result?.data?.length ? (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {result.data.map(p => <PropertyCard key={p.id} property={p} />)}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-300 py-20 text-center">
              <p className="text-gray-500">No properties found matching your criteria.</p>
              <button onClick={() => setFilters({ listing_type: 'sale' })} className="mt-3 text-sm text-brand-600 hover:underline">
                Clear filters
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default function BuyPage() {
  return (
    <Suspense fallback={
      <div className="container-page py-8">
        <div className="h-8 w-64 animate-pulse rounded bg-gray-200 mb-6" />
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-80 animate-pulse rounded-2xl bg-gray-200" />
          ))}
        </div>
      </div>
    }>
      <BuyPageInner />
    </Suspense>
  )
}
