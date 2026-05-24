import Link from 'next/link'
import { MapPin, TrendingUp, Shield, Smartphone } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { HomepageSearch } from '@/components/home/HomepageSearch'
import { FeaturedProperties } from '@/components/home/FeaturedProperties'
import type { Property } from '@/lib/types'

const PROP_SELECT = `
  id, title, listing_type, property_type, status,
  price_kes, rent_per_month_kes, county, estate_name,
  bedrooms, bathrooms, house_size_sqm, is_featured, ardhisasa_verified,
  latitude, longitude, created_at,
  property_images ( id, url, thumbnail_url, is_primary, sort_order ),
  agents ( id, agency_name, verified, rating )
`

export default async function HomePage() {
  const supabase = await createClient()

  const { data: featured } = await supabase
    .from('properties')
    .select(PROP_SELECT)
    .eq('status', 'active')
    .eq('is_featured', true)
    .order('created_at', { ascending: false })
    .limit(6)

  const properties = (featured ?? []) as unknown as Property[]

  return (
    <div style={{ background: '#FAFAF7', color: '#1C1917' }}>

      {/* ── Hero ─────────────────────────────────────────────────────────────── */}
      <section
        className="relative overflow-hidden py-24 sm:py-32 text-white"
        style={{ background: 'linear-gradient(150deg, #142D22 0%, #2D6A4F 65%, #3A8A63 100%)' }}
      >
        {/* Subtle texture overlay */}
        <div
          className="absolute inset-0 opacity-10"
          style={{ backgroundImage: "url('/images/nairobi-hero.jpg')", backgroundSize: 'cover', backgroundPosition: 'center' }}
        />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
          {/* Pill badge */}
          <span
            className="inline-block rounded-full px-4 py-1.5 text-sm font-medium mb-8"
            style={{ background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.2)' }}
          >
            Now available in all 47 counties · M-Pesa enabled
          </span>

          {/* Headline */}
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

          {/* Search */}
          <HomepageSearch />
        </div>
      </section>

      {/* ── Stats bar ────────────────────────────────────────────────────────── */}
      <section style={{ background: 'white', borderBottom: '1px solid #EDE8DF' }}>
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 divide-x py-6" style={{ borderColor: '#EDE8DF' }}>
            {[
              { value: '10,000+', label: 'Active Listings'  },
              { value: '47',      label: 'Counties Covered' },
              { value: '500+',    label: 'Verified Agents'  },
              { value: 'M-Pesa',  label: 'Payments'         },
            ].map(stat => (
              <div key={stat.label} className="px-6 py-2 text-center first:pl-0 last:pr-0">
                <div className="text-2xl font-bold font-display" style={{ color: '#2D6A4F' }}>
                  {stat.value}
                </div>
                <div className="mt-0.5 text-xs" style={{ color: '#78716C' }}>{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Featured properties ───────────────────────────────────────────────── */}
      <section className="py-16" style={{ background: '#FAFAF7' }}>
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Section header */}
          <div className="flex items-end justify-between mb-8">
            <div>
              <h2
                className="font-display font-bold text-3xl sm:text-4xl"
                style={{ color: '#1C1917' }}
              >
                Featured Properties
              </h2>
              <p className="mt-1 text-sm" style={{ color: '#78716C' }}>
                Hand-picked listings across Kenya
              </p>
            </div>
            <Link
              href="/buy?featured=true"
              className="text-sm font-semibold hidden sm:block hover:underline"
              style={{ color: '#2D6A4F' }}
            >
              View all →
            </Link>
          </div>

          {properties.length > 0 ? (
            <FeaturedProperties properties={properties} />
          ) : (
            /* Empty state */
            <div
              className="rounded-2xl border py-20 text-center"
              style={{ borderColor: '#EDE8DF' }}
            >
              <p className="text-sm" style={{ color: '#78716C' }}>
                No featured properties yet — check back soon.
              </p>
              <Link
                href="/buy"
                className="mt-4 inline-block text-sm font-semibold hover:underline"
                style={{ color: '#2D6A4F' }}
              >
                Browse all listings →
              </Link>
            </div>
          )}

          <div className="mt-6 text-center sm:hidden">
            <Link href="/buy?featured=true" className="text-sm font-semibold" style={{ color: '#2D6A4F' }}>
              View all featured →
            </Link>
          </div>
        </div>
      </section>

      {/* ── Why Nyumba.ke ─────────────────────────────────────────────────────── */}
      <section
        className="py-16 border-t"
        style={{ background: 'white', borderColor: '#EDE8DF' }}
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2
            className="font-display font-bold text-3xl sm:text-4xl text-center mb-12"
            style={{ color: '#1C1917' }}
          >
            Why Nyumba.ke?
          </h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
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
                icon: TrendingUp,
                title: 'AI-Powered Search',
                desc:  'Search in Swahili or English and get smart, personalised results.',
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
                style={{ borderColor: '#EDE8DF', background: '#FAFAF7' }}
              >
                <div
                  className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl"
                  style={{ background: '#E8F3EC' }}
                >
                  <item.icon className="h-6 w-6" style={{ color: '#2D6A4F' }} />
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

      {/* ── CTA banner ────────────────────────────────────────────────────────── */}
      <section className="py-20 text-white" style={{ background: '#2D6A4F' }}>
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
              style={{ background: 'white', color: '#2D6A4F' }}
            >
              List Property Free
            </Link>
            <Link
              href="/agents/register"
              className="rounded-xl border px-8 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10"
              style={{ borderColor: 'rgba(255,255,255,0.30)', background: 'rgba(255,255,255,0.08)' }}
            >
              Register as Agent
            </Link>
          </div>
        </div>
      </section>

    </div>
  )
}
