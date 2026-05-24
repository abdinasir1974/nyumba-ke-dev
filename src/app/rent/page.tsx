'use client'

import { Suspense, useState, useEffect, useCallback } from 'react'
import { useSearchParams } from 'next/navigation'
import { LayoutGrid, Map as MapIcon, Loader2, AlertCircle } from 'lucide-react'
import { PropertyCard } from '@/components/property/PropertyCard'
import { PropertyFilters } from '@/components/property/PropertyFilters'
import { AISearch } from '@/components/search/AISearch'
import dynamic from 'next/dynamic'
import { cn } from '@/lib/utils'
import type { Property, PropertyFilters as Filters, PaginatedResponse, ListingType } from '@/lib/types'

const MapView = dynamic(() => import('@/components/map/MapView').then(m => m.MapView), {
  ssr: false,
  loading: () => <div className="h-[500px] animate-pulse rounded-2xl bg-gray-200" />,
})

function RentPageInner() {
  const searchParams = useSearchParams()
  const initialType  = (searchParams.get('listing_type') ?? 'rent') as ListingType

  const [view, setView]           = useState<'grid' | 'map'>('grid')
  const [loading, setLoading]     = useState(true)
  const [result, setResult]       = useState<PaginatedResponse<Property> | null>(null)
  const [fetchError, setFetchError] = useState<string | null>(null)
  const [aiNote, setAiNote]       = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<'rent' | 'short_let'>(
    initialType === 'short_let' ? 'short_let' : 'rent'
  )

  const [filters, setFilters] = useState<Filters>({
    listing_type: activeTab,
    min_bedrooms: searchParams.get('min_bedrooms') ? Number(searchParams.get('min_bedrooms')) : undefined,
    neighborhood: searchParams.get('neighborhood') ?? undefined,
    min_price:    searchParams.get('min_price') ? Number(searchParams.get('min_price')) : undefined,
    max_price:    searchParams.get('max_price') ? Number(searchParams.get('max_price')) : undefined,
  })

  const fetchProperties = useCallback(async (f: Filters) => {
    setLoading(true)
    setFetchError(null)

    const params = new URLSearchParams()
    params.set('listing_type', f.listing_type ?? activeTab)
    if (f.min_bedrooms) params.set('min_bedrooms', String(f.min_bedrooms))
    if (f.neighborhood) params.set('neighborhood', f.neighborhood)
    if (f.min_price)    params.set('min_price',    String(f.min_price))
    if (f.max_price)    params.set('max_price',    String(f.max_price))
    if (f.furnishing)   params.set('furnishing',   f.furnishing)
    if (f.sort)         params.set('sort',         f.sort)
    f.property_type?.forEach(t => params.append('property_type', t))

    try {
      const res  = await fetch(`/api/properties?${params}`)
      const data = await res.json()

      if (!res.ok) {
        const msg = data?.error ?? `Server error ${res.status}`
        console.error('[RentPage] API error:', msg)
        setFetchError(msg)
        setResult(null)
        return
      }

      console.log('[RentPage] loaded:', data?.count, 'properties')
      setResult(data)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to load properties'
      console.error('[RentPage] fetch error:', err)
      setFetchError(msg)
      setResult(null)
    } finally {
      setLoading(false)
    }
  }, [activeTab])

  useEffect(() => { fetchProperties(filters) }, [filters, fetchProperties])

  function switchTab(tab: 'rent' | 'short_let') {
    setActiveTab(tab)
    setFilters(f => ({ ...f, listing_type: tab }))
  }

  return (
    <div className="container-page py-8">
      <div className="mb-6">
        <h1 className="section-heading">
          {activeTab === 'short_let' ? 'Short Let Properties in Kenya' : 'Rental Properties in Kenya'}
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          {result ? `${result.count?.toLocaleString() ?? '—'} properties found` : 'Searching...'}
        </p>
      </div>

      {/* Tabs */}
      <div className="mb-5 flex gap-1 rounded-xl bg-gray-100 p-1 w-fit">
        {(['rent', 'short_let'] as const).map(tab => (
          <button
            key={tab}
            onClick={() => switchTab(tab)}
            className={cn(
              'rounded-lg px-5 py-2 text-sm font-medium transition-colors',
              activeTab === tab ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
            )}
          >
            {tab === 'rent' ? 'Long-term Rent' : 'Short Let'}
          </button>
        ))}
      </div>

      {/* AI Search */}
      <div className="mb-6">
        <AISearch
          onResult={(f, note) => { setFilters({ ...f, listing_type: activeTab }); setAiNote(note) }}
          placeholder={activeTab === 'short_let'
            ? 'e.g. Furnished studio near Westlands for 2 weeks...'
            : 'e.g. 2 bed apartment Kilimani under KES 60K/month...'
          }
        />
        {aiNote && (
          <p className="mt-2 text-sm text-forest-700 bg-forest-50 rounded-lg px-3 py-2">AI: {aiNote}</p>
        )}
      </div>

      <div className="flex gap-6">
        <aside className="hidden w-72 shrink-0 lg:block">
          <PropertyFilters
            listingType={activeTab}
            filters={filters}
            onChange={setFilters}
            totalCount={result?.count}
          />
        </aside>

        <div className="flex-1 min-w-0">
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
              <p className="text-gray-500">No properties found.</p>
              <button onClick={() => setFilters({ listing_type: activeTab })} className="mt-3 text-sm text-brand-600 hover:underline">
                Clear filters
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default function RentPage() {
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
      <RentPageInner />
    </Suspense>
  )
}
