import Link from 'next/link'
import Image from 'next/image'
import { MapPin, BedDouble, Bath, Maximize2, Heart } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { formatKESShort } from '@/lib/constants/kenya'
import { timeAgo } from '@/lib/utils'
import type { Property } from '@/lib/types'

interface PropertyCardProps {
  property: Property
  saved?: boolean
  onSave?: (id: string) => void
  lang?: 'en' | 'sw'
  imageHeight?: number
}

const LISTING_BADGE: Record<string, { label: string; labelSw: string; variant: 'sale' | 'rent' | 'short_let' }> = {
  sale:      { label: 'For Sale',   labelSw: 'Inauzwa',    variant: 'sale'      },
  rent:      { label: 'To Let',     labelSw: 'Kukodishwa', variant: 'rent'      },
  short_let: { label: 'Short Let',  labelSw: 'Kwa Muda',   variant: 'short_let' },
}

export function PropertyCard({ property, saved = false, onSave, lang = 'en', imageHeight }: PropertyCardProps) {
  const listing = LISTING_BADGE[property.listing_type]

  // Resolve cover image from property_images relation
  const cover = property.property_images?.find(i => i.is_primary)?.url
    ?? property.property_images?.[0]?.url
    ?? null

  // Price: use sale price or monthly rent
  const displayPrice = property.listing_type === 'sale'
    ? property.price_kes
    : property.rent_per_month_kes

  // Location: estate_name + county (both plain strings)
  const location = [property.estate_name, property.county].filter(Boolean).join(', ')

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition-shadow hover:shadow-md">
      {/* Image */}
      <Link
        href={`/property/${property.id}`}
        className={`relative block overflow-hidden bg-gray-100 ${imageHeight ? '' : 'aspect-[4/3]'}`}
        style={imageHeight ? { height: imageHeight } : undefined}
      >
        {cover ? (
          <Image
            src={cover}
            alt={property.title}
            fill
            className="object-cover transition-transform duration-300 group-hover:scale-105"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gray-100 text-gray-300">
            <Maximize2 className="h-12 w-12" />
          </div>
        )}

        {/* Badges overlay */}
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {listing && <Badge variant={listing.variant}>{lang === 'sw' ? listing.labelSw : listing.label}</Badge>}
          {property.is_featured && <Badge variant="featured">★ Featured</Badge>}
          {property.listing_type === 'sale' && property.ardhisasa_verified && (
            <Badge variant="verified">✓ Title Verified</Badge>
          )}
          {property.listing_type !== 'sale' && property.agents?.[0]?.verified && (
            <Badge variant="verified">✓ Agent Verified</Badge>
          )}
        </div>

        {/* Save button */}
        {onSave && (
          <button
            onClick={e => { e.preventDefault(); onSave(property.id) }}
            className="absolute right-3 top-3 rounded-full bg-white/90 p-1.5 text-gray-400 shadow backdrop-blur-sm transition hover:text-brand-500"
            aria-label={saved ? 'Remove from saved' : 'Save property'}
          >
            <Heart className={`h-4 w-4 ${saved ? 'fill-brand-500 text-brand-500' : ''}`} />
          </button>
        )}
      </Link>

      {/* Content */}
      <Link href={`/property/${property.id}`} className="flex flex-1 flex-col p-4">
        {/* Price */}
        <div className="flex items-baseline gap-1">
          <span className="text-xl font-bold text-gray-900">
            {displayPrice != null ? formatKESShort(displayPrice) : '—'}
          </span>
          {property.listing_type !== 'sale' && (
            <span className="text-sm text-gray-400">/mo</span>
          )}
        </div>

        {/* Title */}
        <h3 className="mt-1 line-clamp-2 text-sm font-semibold text-gray-800 leading-snug">
          {property.title}
        </h3>

        {/* Location */}
        {location && (
          <div className="mt-1.5 flex items-center gap-1 text-xs text-gray-500">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{location}</span>
          </div>
        )}

        {/* Specs */}
        <div className="mt-3 flex items-center gap-3 text-xs text-gray-500">
          {property.bedrooms != null && (
            <span className="flex items-center gap-1">
              <BedDouble className="h-3.5 w-3.5" />
              {property.bedrooms} {lang === 'sw' ? 'Vyumba' : 'Beds'}
            </span>
          )}
          {property.bathrooms != null && (
            <span className="flex items-center gap-1">
              <Bath className="h-3.5 w-3.5" />
              {property.bathrooms} {lang === 'sw' ? 'Bafu' : 'Baths'}
            </span>
          )}
          {property.house_size_sqm && (
            <span className="flex items-center gap-1">
              <Maximize2 className="h-3.5 w-3.5" />
              {property.house_size_sqm} m²
            </span>
          )}
        </div>

        {/* Footer */}
        <div className="mt-auto flex items-center justify-between pt-3 border-t border-gray-100 text-xs text-gray-400">
          <span>{timeAgo(property.created_at)}</span>
          {property.agents?.[0]?.agency_name && (
            <span className="truncate max-w-[120px]">{property.agents[0].agency_name}</span>
          )}
        </div>
      </Link>
    </article>
  )
}
