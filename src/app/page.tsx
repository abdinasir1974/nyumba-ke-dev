import Link from 'next/link'
import { MapPin, Shield, Smartphone } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { HomepageSearch } from '@/components/home/HomepageSearch'
import { PropertyTabs } from '@/components/home/PropertyTabs'
import { RegisterAgentButton } from '@/components/auth/RegisterAgentButton'
import type { Property } from '@/lib/types'

const PROP_SELECT = `
  id, title, listing_type, property_type, status,
  price_kes, rent_per_month_kes, county, estate_name,
  bedrooms, bathrooms, house_size_sqm, is_featured, ardhisasa_verified,
  latitude, longitude, created_at,
  property_images ( id, url, thumbnail_url, is_primary, sort_order ),
  agents ( id, agency_name, verified, rating )
`

export default async function HomePage({
  searchParams,
}: {
  searchParams: { auth?: string; next?: string }
}) {
  const authParam   = searchParams?.auth
  const nextParam   = searchParams?.next ?? '/register/agent'
  const autoOpenAuth = authParam === 'login'
  const supabase = await createClient()

  const [{ data: saleData }, { data: rentData }] = await Promise.all([
    supabase
      .from('properties')
      .select(PROP_SELECT)
      .eq('status', 'active')
      .eq('listing_type', 'sale')
      .order('created_at', { ascending: false })
      .limit(6),
    supabase
      .from('properties')
      .select(PROP_SELECT)
      .eq('status', 'active')
      .eq('listing_type', 'rent')
      .order('created_at', { ascending: false })
      .limit(6),
  ])

  const saleProperties = (saleData ?? []) as unknown as Property[]
  const rentProperties = (rentData ?? []) as unknown as Property[]

  return (
    <div style={{ background: '#FAFAF7', color: '#1C1917' }}>

      {/* ── Hero ──────────────────────────────────────────────────────────── */}
      <section
        className="relative overflow-hidden text-white"
        style={{
          background: 'linear-gradient(150deg, #142D22 0%, #265C3E 65%, #337A55 100%)',
          paddingTop: '60px',
          paddingBottom: '52px',
        }}
      >
        <div
          className="absolute inset-0 opacity-10"
          style={{
            backgroundImage: "url('/images/nairobi-hero.jpg')",
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
          <span
            className="inline-block rounded-full px-4 py-1.5 text-sm font-medium mb-8"
            style={{ background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.2)' }}
          >
            Now available in all 47 counties · M-Pesa enabled
          </span>

          <h1 className="font-display font-bold leading-[1.1] text-5xl sm:text-6xl lg:text-7xl mb-5">
            Find Your Home
            <br />
            <em className="not-italic" style={{ color: '#A8D5BE' }}>in Kenya</em>
          </h1>

          <p className="text-lg mb-1" style={{ color: 'rgba(255,255,255,0.70)' }}>
            Search in English or Swahili · Pay with M-Pesa · 10,000+ listings
          </p>
          <p className="text-sm italic mb-12" style={{ color: 'rgba(255,255,255,0.45)' }}>
            Nyumba yako, sehemu yako ya moyo.
          </p>

          <HomepageSearch />
        </div>
      </section>

      {/* ── Stats bar ─────────────────────────────────────────────────────── */}
      <section style={{ background: 'white', borderBottom: '1px solid #E9E3DA' }}>
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div
            className="grid grid-cols-2 md:grid-cols-4 divide-x"
            style={{ borderColor: '#E9E3DA', paddingTop: '18px', paddingBottom: '18px' }}
          >
            {[
              { value: '10,000+', label: 'Active Listings'  },
              { value: '47',      label: 'Counties Covered' },
              { value: '500+',    label: 'Verified Agents'  },
              { value: 'M-Pesa',  label: 'Payments'         },
            ].map(stat => (
              <div key={stat.label} className="px-6 text-center first:pl-0 last:pr-0">
                <div className="text-2xl font-bold font-display" style={{ color: '#265C3E' }}>
                  {stat.value}
                </div>
                <div className="mt-0.5 text-xs" style={{ color: '#78716C' }}>{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Property grid ─────────────────────────────────────────────────── */}
      <section style={{ background: '#FAFAF7', paddingTop: '52px', paddingBottom: '52px' }}>
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between mb-8">
            <div>
              <h2 className="font-display font-bold text-3xl sm:text-4xl" style={{ color: '#1C1917' }}>
                Properties
              </h2>
              <p className="mt-1 text-sm" style={{ color: '#78716C' }}>
                Browse listings across Kenya
              </p>
            </div>
            <Link
              href="/buy"
              className="text-sm font-semibold hidden sm:block hover:underline"
              style={{ color: '#265C3E' }}
            >
              View all →
            </Link>
          </div>

          <PropertyTabs saleProperties={saleProperties} rentProperties={rentProperties} />
        </div>
      </section>

      {/* ── Why Nyumba.ke ─────────────────────────────────────────────────── */}
      <section
        className="border-t"
        style={{
          background: 'white',
          borderColor: '#E9E3DA',
          paddingTop: '52px',
          paddingBottom: '52px',
        }}
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2
            className="font-display font-bold text-3xl sm:text-4xl text-center mb-12"
            style={{ color: '#1C1917' }}
          >
            Why Nyumba.ke?
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
            {[
              {
                icon: MapPin,
                title: 'All 47 Counties',
                desc:  'Find property anywhere in Kenya, from Nairobi CBD to Lamu Island.',
              },
              {
                icon: Smartphone,
                title: 'M-Pesa Payments',
                desc:  'Pay viewing fees and deposits directly with M-Pesa — no bank needed.',
              },
              {
                icon: Shield,
                title: 'Verified Listings',
                desc:  'Agent-verified rentals and Ardhisasa title deed validation for sale properties.',
              },
            ].map(item => (
              <div
                key={item.title}
                className="rounded-2xl border p-6 text-center"
                style={{ borderColor: '#E9E3DA', background: '#FAFAF7' }}
              >
                <div
                  className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl"
                  style={{ background: '#E8F3EC' }}
                >
                  <item.icon className="h-6 w-6" style={{ color: '#265C3E' }} />
                </div>
                <h3 className="text-base font-semibold" style={{ color: '#1C1917' }}>
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed" style={{ color: '#78716C' }}>
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA banner ────────────────────────────────────────────────────── */}
      <section
        className="text-white"
        style={{ background: '#265C3E', paddingTop: '52px', paddingBottom: '52px' }}
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="font-display font-bold text-3xl sm:text-4xl mb-3">
            Ready to List or Find?
          </h2>
          <p className="mb-10 text-lg" style={{ color: 'rgba(255,255,255,0.70)' }}>
            Join thousands of Kenyans buying, selling, and renting property every day.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link
              href="/dashboard/new"
              className="rounded-xl px-8 py-3 text-sm font-semibold transition-colors hover:bg-gray-50"
              style={{ background: 'white', color: '#265C3E' }}
            >
              List Property Free
            </Link>
            <RegisterAgentButton
              autoOpen={autoOpenAuth}
              redirectTo={nextParam}
              className="rounded-xl border px-8 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10"
              style={{ borderColor: 'rgba(255,255,255,0.30)', background: 'rgba(255,255,255,0.08)' }}
            >
              Register as Agent
            </RegisterAgentButton>
          </div>
        </div>
      </section>

    </div>
  )
}
