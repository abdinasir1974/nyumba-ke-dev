import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { Eye, Home, MessageSquare, TrendingUp, PlusCircle } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { PropertyCard } from '@/components/property/PropertyCard'
import { formatKES } from '@/lib/constants/kenya'
import type { Property } from '@/lib/types'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const [{ data: listings }, { data: enquiries }, { data: profile }] = await Promise.all([
    supabase
      .from('properties')
      .select(`id, title, listing_type, property_type, status, price_kes, rent_per_month_kes, county, estate_name, bedrooms, bathrooms, house_size_sqm, is_featured, ardhisasa_verified, latitude, longitude, whatsapp_contact, created_at, property_images ( id, url, thumbnail_url, is_primary, sort_order ), agents ( id, agency_name, verified, rating, users!agents_user_id_fkey ( full_name, avatar_url ) )`)
      .eq('owner_id', user!.id)
      .order('created_at', { ascending: false })
      .limit(6),
    supabase
      .from('enquiries')
      .select(`
        id,
        message,
        phone_number,
        status,
        created_at,
        users:profiles!sender_id ( id, full_name, phone_number ),
        property:properties!property_id ( title )
      `)
      .in(
        'property_id',
        (await supabase.from('properties').select('id').eq('owner_id', user!.id)).data?.map(p => p.id) ?? []
      )
      .order('created_at', { ascending: false })
      .limit(5),
    supabase.from('profiles').select('*').eq('id', user!.id).single(),
  ])

  const totalViews = 0
  const activeListings = listings?.filter(p => p.status === 'active').length ?? 0
  const newEnquiries   = enquiries?.filter(i => i.status === 'new').length ?? 0

  const displayName = profile?.full_name?.split(' ')[0] ?? user?.email?.split('@')[0] ?? 'there'

  return (
    <div className="space-y-8">
      {/* Greeting */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-display font-bold text-gray-900">
            Habari, {displayName}! 👋
          </h1>
          <p className="mt-1 text-sm text-gray-500">Here&apos;s your property overview.</p>
        </div>
        <Link href="/dashboard/new">
          <Button>
            <PlusCircle className="h-4 w-4" /> Add Listing
          </Button>
        </Link>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Active Listings', value: activeListings,         icon: Home,           color: 'brand'  },
          { label: 'Total Views',     value: totalViews,             icon: Eye,            color: 'blue'   },
          { label: 'New Enquiries',   value: newEnquiries,           icon: MessageSquare,  color: 'forest' },
          { label: 'Total Listings',  value: listings?.length ?? 0,  icon: TrendingUp,     color: 'purple' },
        ].map(stat => (
          <div key={stat.label} className="card p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">{stat.label}</p>
              <div className={`rounded-lg bg-${stat.color}-50 p-2`}>
                <stat.icon className={`h-4 w-4 text-${stat.color}-600`} />
              </div>
            </div>
            <p className="mt-2 text-3xl font-bold text-gray-900">{stat.value?.toLocaleString() ?? '—'}</p>
          </div>
        ))}
      </div>

      {/* Recent listings */}
      {listings && listings.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Your Listings</h2>
            <Link href="/dashboard/listings" className="text-sm text-brand-600 hover:underline">View all</Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {listings.map(p => <PropertyCard key={p.id} property={p as unknown as Property} />)}
          </div>
        </section>
      )}

      {/* Empty state */}
      {(!listings || listings.length === 0) && (
        <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-gray-200 py-20 text-center">
          <Home className="h-12 w-12 text-gray-300" />
          <p className="mt-4 text-lg font-medium text-gray-700">No listings yet</p>
          <p className="mt-1 text-sm text-gray-500">Add your first property to start reaching buyers and renters.</p>
          <Link href="/dashboard/new" className="mt-5">
            <Button>
              <PlusCircle className="h-4 w-4" /> Add First Listing
            </Button>
          </Link>
        </div>
      )}

      {/* Recent enquiries */}
      {enquiries && enquiries.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Recent Enquiries</h2>
            <Link href="/dashboard/enquiries" className="text-sm text-brand-600 hover:underline">View all</Link>
          </div>
          <div className="card overflow-hidden">
            <table className="w-full text-sm">
              <thead className="border-b border-gray-100 bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left font-medium text-gray-500">From</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-500 hidden sm:table-cell">Property</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-500">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {enquiries.map(inq => (
                  <tr key={inq.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-800">
                        {(inq.users as { full_name?: string } | null)?.full_name ?? inq.phone_number}
                      </p>
                      <p className="text-xs text-gray-400">{inq.phone_number}</p>
                    </td>
                    <td className="hidden px-4 py-3 text-gray-600 sm:table-cell">
                      <span className="line-clamp-1">{(inq.property as { title?: string })?.title}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        inq.status === 'new' ? 'bg-brand-50 text-brand-700' : 'bg-gray-100 text-gray-600'
                      }`}>
                        {inq.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  )
}
