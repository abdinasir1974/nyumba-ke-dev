import Link from 'next/link'
import { MapPin, TrendingUp, Shield, Phone } from 'lucide-react'
import { HeroSearch } from '@/components/search/HeroSearch'
import { PropertyCard } from '@/components/property/PropertyCard'
import { Button } from '@/components/ui/Button'
import { createClient } from '@/lib/supabase/server'
import type { Property } from '@/lib/types'

export default async function HomePage() {
  const supabase = await createClient()

  const PROP_SELECT = `
    id, title, listing_type, property_type, status,
    price_kes, rent_per_month_kes, county, estate_name,
    bedrooms, bathrooms, house_size_sqm, is_featured, ardhisasa_verified,
    latitude, longitude, created_at,
    property_images ( id, url, thumbnail_url, is_primary, sort_order ),
    agents ( id, agency_name, verified, rating, users!agents_user_id_fkey ( full_name, avatar_url ) )
  `

  const { data: featured } = await supabase
    .from('properties')
    .select(PROP_SELECT)
    .eq('status', 'active')
    .eq('is_featured', true)
    .order('created_at', { ascending: false })
    .limit(6)

  const { data: newest } = await supabase
    .from('properties')
    .select(PROP_SELECT)
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .limit(8)

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-gray-900 via-gray-800 to-brand-950 py-20 text-white">
        <div className="absolute inset-0 bg-[url('/images/nairobi-hero.jpg')] bg-cover bg-center opacity-20" />
        <div className="relative container-page text-center">
          <span className="inline-block rounded-full bg-brand-500/20 px-4 py-1.5 text-sm font-medium text-brand-300 ring-1 ring-brand-500/30">
            Now available in all 47 counties
          </span>
          <h1 className="mt-4 text-4xl font-display font-bold leading-tight sm:text-5xl lg:text-6xl">
            Find Your Home in Kenya
          </h1>
          <p className="mt-3 text-lg text-gray-300 sm:text-xl">
            Search in English or Swahili · Pay with M-Pesa · 10,000+ listings
          </p>
          <p className="text-sm text-gray-400 mt-1 italic">Nyumba yako, sehemu yako ya moyo.</p>
          <div className="mt-8">
            <HeroSearch />
          </div>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {[
              { href: '/buy',                          label: 'Buy'        },
              { href: '/rent',                         label: 'Rent'       },
              { href: '/rent?listing_type=short_let',  label: 'Short Let'  },
              { href: '/buy?property_type=land',       label: 'Land/Plots' },
            ].map(link => (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-full border border-white/20 bg-white/10 px-5 py-2 text-sm font-medium text-white backdrop-blur transition hover:bg-white/20"
              >
                {link.label}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Stats bar */}
      <section className="border-b border-gray-200 bg-white">
        <div className="container-page grid grid-cols-2 divide-x divide-gray-200 py-5 md:grid-cols-4">
          {[
            { label: 'Active Listings',   value: '10,000+' },
            { label: 'Counties Covered',  value: '47'      },
            { label: 'Verified Agents',   value: '500+'    },
            { label: 'M-Pesa Payments',   value: 'Enabled' },
          ].map(stat => (
            <div key={stat.label} className="px-6 py-3 text-center first:pl-0 last:pr-0">
              <div className="text-2xl font-bold text-brand-700">{stat.value}</div>
              <div className="mt-0.5 text-xs text-gray-500">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Featured */}
      {featured && featured.length > 0 && (
        <section className="container-page py-14">
          <div className="flex items-center justify-between">
            <h2 className="section-heading">Featured Properties</h2>
            <Link href="/buy?featured=true" className="text-sm font-medium text-brand-600 hover:underline">View all →</Link>
          </div>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map(p => <PropertyCard key={p.id} property={p as unknown as Property} />)}
          </div>
        </section>
      )}

      {/* Newest */}
      {newest && newest.length > 0 && (
        <section className="bg-gray-50 py-14">
          <div className="container-page">
            <div className="flex items-center justify-between">
              <h2 className="section-heading">New Listings</h2>
              <Link href="/buy" className="text-sm font-medium text-brand-600 hover:underline">Browse all →</Link>
            </div>
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {newest.map(p => <PropertyCard key={p.id} property={p as unknown as Property} />)}
            </div>
          </div>
        </section>
      )}

      {/* Value props */}
      <section className="container-page py-16">
        <h2 className="section-heading text-center">Why Nyumba.ke?</h2>
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: MapPin,     title: 'All 47 Counties',    desc: 'Find property anywhere in Kenya, from Nairobi to Turkana.' },
            { icon: Phone,      title: 'M-Pesa Payments',    desc: 'Pay viewing fees and deposits directly with M-Pesa.' },
            { icon: TrendingUp, title: 'AI-Powered Search',  desc: 'Search in Swahili or English and get smart, personalised results.' },
            { icon: Shield,     title: 'Verified Listings',  desc: 'Agent-verified properties with title deed information.' },
          ].map(item => (
            <div key={item.title} className="card p-6 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50">
                <item.icon className="h-6 w-6 text-brand-600" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-gray-900">{item.title}</h3>
              <p className="mt-2 text-sm text-gray-500">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="bg-brand-600 py-14 text-white">
        <div className="container-page text-center">
          <h2 className="text-3xl font-display font-bold">Have a Property to List?</h2>
          <p className="mt-2 text-brand-100">Reach thousands of buyers and renters across Kenya for free.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/dashboard/new">
              <Button variant="outline" size="lg" className="border-white text-brand-700 bg-white hover:bg-gray-50">
                List Property Free
              </Button>
            </Link>
            <Link href="/agents">
              <Button variant="ghost" size="lg" className="text-white hover:bg-brand-500">
                Find an Agent
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}
