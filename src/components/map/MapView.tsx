'use client'

import { useState, useCallback, useRef } from 'react'
import Map, { Marker, Popup, NavigationControl, type MapRef } from 'react-map-gl'
import 'mapbox-gl/dist/mapbox-gl.css'
import { MAPBOX_TOKEN, NAIROBI_VIEW, MAP_STYLE, KENYA_BOUNDS } from '@/lib/mapbox/config'
import { formatKESShort } from '@/lib/constants/kenya'
import type { Property, MapViewState } from '@/lib/types'
import Link from 'next/link'
import { X, BedDouble, Bath } from 'lucide-react'

interface MapViewProps {
  properties: Property[]
  height?: string
  initialView?: MapViewState
}

export function MapView({ properties, height = '500px', initialView }: MapViewProps) {
  const mapRef = useRef<MapRef>(null)
  const [viewState, setViewState] = useState(initialView ?? NAIROBI_VIEW)
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null)

  const handleMapClick = useCallback(() => setSelectedProperty(null), [])

  const fitToProperties = useCallback(() => {
    if (!mapRef.current || properties.length === 0) return
    const lats = properties.map(p => p.latitude!).filter(Boolean)
    const lngs = properties.map(p => p.longitude!).filter(Boolean)
    if (!lats.length) return
    mapRef.current.fitBounds(
      [[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]],
      { padding: 60, duration: 800 }
    )
  }, [properties])

  return (
    <div style={{ height }} className="relative w-full overflow-hidden rounded-2xl">
      <Map
        ref={mapRef}
        {...viewState}
        onMove={e => setViewState(e.viewState)}
        mapStyle={MAP_STYLE}
        mapboxAccessToken={MAPBOX_TOKEN}
        maxBounds={KENYA_BOUNDS}
        onClick={handleMapClick}
        style={{ width: '100%', height: '100%' }}
      >
        <NavigationControl position="top-right" />

        {/* Property markers */}
        {properties.map(property => {
          if (!property.latitude || !property.longitude) return null
          return (
            <Marker
              key={property.id}
              latitude={property.latitude}
              longitude={property.longitude}
              anchor="bottom"
              onClick={e => { e.originalEvent.stopPropagation(); setSelectedProperty(property) }}
            >
              <div className={`
                flex cursor-pointer items-center gap-1 rounded-full border-2 border-white
                px-2 py-1 text-xs font-bold shadow-md transition-transform hover:scale-110
                ${selectedProperty?.id === property.id
                  ? 'bg-brand-600 text-white scale-110'
                  : 'bg-white text-brand-700 hover:bg-brand-50'
                }
              `}>
                {formatKESShort(property.price_kes ?? property.rent_per_month_kes ?? 0)}
              </div>
            </Marker>
          )
        })}

        {/* Popup */}
        {selectedProperty && selectedProperty.latitude && selectedProperty.longitude && (
          <Popup
            latitude={selectedProperty.latitude}
            longitude={selectedProperty.longitude}
            anchor="top"
            onClose={() => setSelectedProperty(null)}
            closeButton={false}
            maxWidth="280px"
          >
            <div className="relative p-0 font-sans">
              <button
                onClick={() => setSelectedProperty(null)}
                className="absolute right-2 top-2 z-10 rounded-full bg-white/80 p-0.5 text-gray-500 hover:text-gray-800"
              >
                <X className="h-3.5 w-3.5" />
              </button>

              {(selectedProperty.property_images?.[0]?.url) && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={selectedProperty.property_images.find(i => i.is_primary)?.url ?? selectedProperty.property_images[0].url}
                  alt={selectedProperty.title}
                  className="h-32 w-full rounded-t-lg object-cover"
                />
              )}

              <div className="p-3">
                <p className="text-base font-bold text-brand-700">
                  {formatKESShort(selectedProperty.price_kes ?? selectedProperty.rent_per_month_kes ?? 0)}
                  {selectedProperty.listing_type !== 'sale' && <span className="text-xs font-normal text-gray-500">/mo</span>}
                </p>
                <p className="mt-0.5 text-sm font-medium text-gray-800 line-clamp-2">
                  {selectedProperty.title}
                </p>
                <div className="mt-1.5 flex items-center gap-3 text-xs text-gray-500">
                  {selectedProperty.bedrooms != null && (
                    <span className="flex items-center gap-0.5"><BedDouble className="h-3 w-3" /> {selectedProperty.bedrooms}</span>
                  )}
                  {selectedProperty.bathrooms != null && (
                    <span className="flex items-center gap-0.5"><Bath className="h-3 w-3" /> {selectedProperty.bathrooms}</span>
                  )}
                  {(selectedProperty.estate_name ?? selectedProperty.county) && (
                    <span>{selectedProperty.estate_name ?? selectedProperty.county}</span>
                  )}
                </div>
                <Link
                  href={`/property/${selectedProperty.id}`}
                  className="mt-2.5 block w-full rounded-lg bg-brand-600 py-1.5 text-center text-xs font-semibold text-white hover:bg-brand-700"
                >
                  View Details
                </Link>
              </div>
            </div>
          </Popup>
        )}
      </Map>

      {/* Fit-to-markers button */}
      {properties.length > 0 && (
        <button
          onClick={fitToProperties}
          className="absolute bottom-4 left-4 rounded-lg bg-white px-3 py-2 text-xs font-medium text-gray-700 shadow-md hover:bg-gray-50"
        >
          Fit All ({properties.length})
        </button>
      )}
    </div>
  )
}
