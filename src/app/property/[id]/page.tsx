import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import {
  MapPin, BedDouble, Bath, Maximize2, Shield, Phone, MessageSquare,
  Share2, Heart, Car, ChevronLeft, CheckCircle2, Droplets, Zap
} from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { formatKES } from '@/lib/constants/kenya'
import { PROPERTY_TYPE_LABELS } from '@/lib/constants/kenya'
import { timeAgo } from '@/lib/utils'
import dynamic from 'next/dynamic'
import type { Property } from '@/lib/types'

const UnifiedMap = dynamic(() => import('@/components/UnifiedMap'), { ssr: false })

interface Props {
  params: Promise<{ id: string }>
}

const PROPERTY_SELECT = `
  id, title, listing_type, property_type, status,
  price_kes, rent_per_month_kes, rent_advance_months, deposit_amount_kes,
  county, sub_county, estate_name, address, nearest_landmark,
  bedrooms, bathrooms, car_spaces, house_size_sqm, plot_size_acres,
  title_deed_type, ardhisasa_verified, water_source, power_backup,
  security_features, has_servant_quarters, has_dsq, is_furnished, is_featured,
  latitude, longitude, whatsapp_contact, created_at,
  property_images ( id, url, thumbnail_url, is_primary, sort_order ),
  agents (
    id, agency_name, mpesa_phone, whatsapp_number, verified, rating,
    users!agents_user_id_fkey ( full_name, phone, avatar_url )
  )
`

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const supabase = await createClient()
  const { data } = await supabase
    .from('properties')
    .select('title, property_images ( url, is_primary )')
    .eq('id', id)
    .single()

  if (!data) return { title: 'Property Not Found' }

  const coverUrl = (data.property_images as { url: string; is_primary: boolean }[])
    ?.find(i => i.is_primary)?.url
    ?? (data.property_images as { url: string }[])?.[0]?.url

  return {
    title: data.title,
    openGraph: {
      title:  data.title,
      images: coverUrl ? [coverUrl] : [],
    },
  }
}

export default async function PropertyDetailPage({ params }: Props) {
  const { id } = await params
  const supabase = await createClient()

  const { data: property, error } = await supabase
    .from('properties')
    .select(PROPERTY_SELECT)
    .eq('id', id)
    .single()

  if (error || !property) notFound()

  const p = property as unknown as Property
  const agentRaw = Array.isArray(p.agents) ? p.agents[0] ?? null : p.agents ?? null
  const agent = agentRaw ? {
    ...agentRaw,
    users: Array.isArray(agentRaw.users) ? agentRaw.users[0] ?? null : agentRaw.users ?? null,
  } : null
  const typeLabel = PROPERTY_TYPE_LABELS[p.property_type]?.en ?? p.property_type

  // Resolve images
  const images = (p.property_images ?? []).sort((a, b) => {
    if (a.is_primary) return -1
    if (b.is_primary) return 1
    return a.sort_order - b.sort_order
  })

  // Display price
  const price = p.listing_type === 'sale' ? p.price_kes : p.rent_per_month_kes
  const location = [p.address, p.estate_name, p.sub_county, p.county].filter(Boolean).join(', ')

  return (
    <div className="container-page py-8">
      {/* Breadcrumb */}
      <nav className="mb-5 flex items-center gap-2 text-sm text-gray-500">
        <Link href="/" className="hover:text-brand-600">Home</Link>
        <ChevronLeft className="h-3.5 w-3.5 rotate-180" />
        <Link href={p.listing_type === 'sale' ? '/buy' : '/rent'} className="hover:text-brand-600 capitalize">
          {p.listing_type === 'sale' ? 'Buy' : 'Rent'}
        </Link>
        <ChevronLeft className="h-3.5 w-3.5 rotate-180" />
        <span className="truncate text-gray-800">{p.title}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Main column */}
        <div className="lg:col-span-2 space-y-6">
          {/* Image gallery */}
          <div className="overflow-hidden rounded-2xl">
            {images.length > 0 ? (
              <div className="grid grid-cols-4 grid-rows-2 gap-2 h-[400px]">
                <div className="col-span-3 row-span-2 relative">
                  <Image
                    src={images[0].url}
                    alt={p.title}
                    fill
                    className="object-cover"
                    priority
                    sizes="(max-width: 1024px) 100vw, 60vw"
                  />
                </div>
                {images.slice(1, 3).map((img, i) => (
                  <div key={img.id} className="relative">
                    <Image src={img.url} alt={`View ${i + 2}`} fill className="object-cover" sizes="20vw" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="h-80 bg-gray-100 flex items-center justify-center rounded-2xl">
                <Maximize2 className="h-12 w-12 text-gray-300" />
              </div>
            )}
          </div>

          {/* Title + badges */}
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={p.listing_type === 'sale' ? 'sale' : p.listing_type === 'rent' ? 'rent' : 'short_let'}>
                {p.listing_type === 'sale' ? 'For Sale' : p.listing_type === 'rent' ? 'To Let' : 'Short Let'}
              </Badge>
              <Badge variant="default" className="capitalize">{typeLabel}</Badge>
              {p.is_featured && <Badge variant="featured">★ Featured</Badge>}
              {p.listing_type === 'sale' && p.ardhisasa_verified && (
                <Badge variant="verified">✓ Ardhisasa Verified</Badge>
              )}
              {p.listing_type !== 'sale' && agent?.verified && (
                <Badge variant="verified">✓ Agent Verified</Badge>
              )}
            </div>

            <h1 className="mt-3 text-2xl font-display font-bold text-gray-900 sm:text-3xl">{p.title}</h1>

            <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-gray-500">
              {location && (
                <span className="flex items-center gap-1">
                  <MapPin className="h-4 w-4 shrink-0" />
                  {location}
                </span>
              )}
              <span className="text-gray-300">·</span>
              <span>Listed {timeAgo(p.created_at)}</span>
            </div>

            {/* Price */}
            <div className="mt-4 flex items-baseline gap-2">
              <span className="text-3xl font-bold text-brand-700">
                {price != null ? formatKES(price) : '—'}
              </span>
              {p.listing_type !== 'sale' && <span className="text-gray-500">/ month</span>}
            </div>
            {p.rent_advance_months != null && p.listing_type !== 'sale' && (
              <p className="text-sm text-gray-500">{p.rent_advance_months} months advance required</p>
            )}
            {p.deposit_amount_kes != null && p.listing_type !== 'sale' && (
              <p className="text-sm text-gray-500">Deposit: {formatKES(p.deposit_amount_kes)}</p>
            )}
          </div>

          {/* Specs */}
          <div className="grid grid-cols-2 gap-3 rounded-2xl border border-gray-200 p-5 sm:grid-cols-4">
            {p.bedrooms     != null && <Spec icon={BedDouble}  label="Bedrooms"    value={`${p.bedrooms}`} />}
            {p.bathrooms    != null && <Spec icon={Bath}       label="Bathrooms"   value={`${p.bathrooms}`} />}
            {p.house_size_sqm       && <Spec icon={Maximize2}  label="Size"        value={`${p.house_size_sqm} m²`} />}
            {p.car_spaces   != null && p.car_spaces > 0 && <Spec icon={Car} label="Parking" value={`${p.car_spaces}`} />}
          </div>

          {/* Extra features */}
          {(p.water_source || p.power_backup || p.has_servant_quarters || p.has_dsq || p.is_furnished) && (
            <section className="rounded-2xl border border-gray-200 p-5">
              <h2 className="mb-3 text-base font-semibold text-gray-900">Features</h2>
              <div className="flex flex-wrap gap-2">
                {p.water_source    && <FeatureBadge icon={Droplets}     label={`Water: ${p.water_source}`} />}
                {p.power_backup    && <FeatureBadge icon={Zap}          label={`Backup power: ${p.power_backup}`} />}
                {p.is_furnished    && <FeatureBadge icon={CheckCircle2} label="Furnished" />}
                {p.has_servant_quarters && <FeatureBadge icon={CheckCircle2} label="Servant quarters" />}
                {p.has_dsq         && <FeatureBadge icon={CheckCircle2} label="DSQ" />}
              </div>
            </section>
          )}

          {/* Security */}
          {p.security_features && p.security_features.length > 0 && (
            <section>
              <h2 className="text-lg font-semibold text-gray-900">Security</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {p.security_features.map(f => (
                  <span key={f} className="flex items-center gap-1.5 rounded-lg bg-gray-100 px-3 py-1.5 text-sm text-gray-700">
                    <Shield className="h-3.5 w-3.5 text-forest-600" /> {f}
                  </span>
                ))}
              </div>
            </section>
          )}

          {/* Unified location + nearby services map */}
          {p.latitude && p.longitude && (
            <section>
              <h2 className="text-lg font-semibold text-gray-900">Location &amp; Nearby</h2>
              <p className="mb-3 text-sm text-gray-500">Schools, hospitals, shops and more within 5 km</p>
              <UnifiedMap lat={p.latitude} lng={p.longitude} />
            </section>
          )}

          {/* Land details — sale properties only */}
          {p.listing_type === 'sale' && (p.title_deed_type || p.plot_size_acres) && (
            <section className="rounded-2xl border border-gray-200 p-5">
              <h2 className="mb-3 text-base font-semibold text-gray-900">Land Details</h2>
              <dl className="grid grid-cols-2 gap-3 text-sm">
                {p.title_deed_type && (
                  <>
                    <dt className="text-gray-500">Title Deed</dt>
                    <dd className="font-medium text-gray-800">{p.title_deed_type}</dd>
                  </>
                )}
                {p.ardhisasa_verified && (
                  <>
                    <dt className="text-gray-500">Ardhisasa</dt>
                    <dd className="font-medium text-forest-700">✓ Verified on Ardhisasa</dd>
                  </>
                )}
                {p.plot_size_acres && (
                  <>
                    <dt className="text-gray-500">Plot Size</dt>
                    <dd className="font-medium text-gray-800">{p.plot_size_acres} acres</dd>
                  </>
                )}
                {p.nearest_landmark && (
                  <>
                    <dt className="text-gray-500">Near</dt>
                    <dd className="font-medium text-gray-800">{p.nearest_landmark}</dd>
                  </>
                )}
              </dl>
            </section>
          )}

          {/* Agent EARB verification — rental properties only */}
          {p.listing_type !== 'sale' && agent?.verified && (
            <section className="rounded-2xl border border-forest-200 bg-forest-50 p-5">
              <div className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-forest-600" />
                <h2 className="text-base font-semibold text-forest-800">Agent Verified</h2>
              </div>
              <p className="mt-2 text-sm text-forest-700">
                This rental is listed by a verified agent. Agent credentials have been confirmed by Nyumba.ke.
              </p>
            </section>
          )}
        </div>

        {/* Sidebar */}
        <aside className="space-y-5">
          {/* Agent / contact card */}
          {(agent || p.whatsapp_contact) && (
            <div className="card p-5 sticky top-24">
              {agent && (
                <>
                  <div className="flex items-center gap-3">
                    {agent.users?.avatar_url ? (
                      <Image
                        src={agent.users.avatar_url}
                        alt={agent.users.full_name ?? 'Agent'}
                        width={48} height={48}
                        className="rounded-full object-cover"
                      />
                    ) : (
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-100 text-brand-700 font-bold text-lg">
                        {(agent.users?.full_name ?? 'A')[0]}
                      </div>
                    )}
                    <div>
                      <p className="font-semibold text-gray-900">{agent.users?.full_name}</p>
                      {agent.agency_name && <p className="text-sm text-gray-500">{agent.agency_name}</p>}
                      {agent.verified && (
                        <span className="flex items-center gap-1 text-xs text-forest-600 font-medium">
                          <Shield className="h-3 w-3" /> Verified Agent
                        </span>
                      )}
                    </div>
                  </div>
                  {agent.rating > 0 && (
                    <p className="mt-2 text-sm text-gray-500">★ {agent.rating.toFixed(1)}</p>
                  )}
                </>
              )}

              <div className="mt-4 space-y-2">
                <a
                  href={`https://wa.me/${agent?.whatsapp_number ?? p.whatsapp_contact}?text=${encodeURIComponent(`Hi, I saw ${p.title} on Nyumba.ke`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Button className="w-full" size="md">
                    <Phone className="h-4 w-4" /> WhatsApp
                  </Button>
                </a>
                <Button variant="outline" className="w-full">
                  <MessageSquare className="h-4 w-4" /> Send Inquiry
                </Button>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="flex-1">
              <Heart className="h-4 w-4" /> Save
            </Button>
            <Button variant="outline" size="sm" className="flex-1">
              <Share2 className="h-4 w-4" /> Share
            </Button>
          </div>

          <p className="text-center text-xs text-gray-400">Property ID: {p.id.split('-')[0].toUpperCase()}</p>
        </aside>
      </div>
    </div>
  )
}

function Spec({ icon: Icon, label, value }: { icon: React.ComponentType<{ className?: string }>; label: string; value: string }) {
  return (
    <div className="flex items-center gap-2">
      <Icon className="h-4 w-4 text-gray-400 shrink-0" />
      <div>
        <p className="text-xs text-gray-500">{label}</p>
        <p className="text-sm font-semibold text-gray-900">{value}</p>
      </div>
    </div>
  )
}

function FeatureBadge({ icon: Icon, label }: { icon: React.ComponentType<{ className?: string }>; label: string }) {
  return (
    <span className="flex items-center gap-1.5 rounded-lg bg-green-50 px-3 py-1.5 text-sm text-forest-700">
      <Icon className="h-3.5 w-3.5 text-forest-600" /> {label}
    </span>
  )
}
