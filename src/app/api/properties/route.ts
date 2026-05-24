import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import type { PropertyFilters } from '@/lib/types'

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams
  const supabase = await createClient()

  const page  = Math.max(1, parseInt(sp.get('page')  ?? '1'))
  const limit = Math.min(50, parseInt(sp.get('limit') ?? '24'))
  const from  = (page - 1) * limit
  const to    = from + limit - 1

  let query = supabase
    .from('properties')
    .select(`
      *,
      county:counties(id, name, code),
      agent:agents(id, agency_name, verified_agent, rating, whatsapp_number,
        profile:profiles(full_name, avatar_url, phone_number)
      )
    `, { count: 'exact' })
    .eq('status', 'active')

  // Apply filters
  const listingType = sp.get('listing_type')
  if (listingType) query = query.eq('listing_type', listingType)

  const propertyTypes = sp.getAll('property_type')
  if (propertyTypes.length) query = query.in('property_type', propertyTypes)

  const countyId = sp.get('county_id')
  if (countyId) query = query.eq('county_id', parseInt(countyId))

  const neighborhood = sp.get('neighborhood')
  if (neighborhood) query = query.ilike('neighborhood', `%${neighborhood}%`)

  const minPrice = sp.get('min_price')
  if (minPrice) query = query.gte('price', parseInt(minPrice))

  const maxPrice = sp.get('max_price')
  if (maxPrice) query = query.lte('price', parseInt(maxPrice))

  const minBeds = sp.get('min_bedrooms')
  if (minBeds) query = query.gte('bedrooms', parseInt(minBeds))

  const furnishing = sp.get('furnishing')
  if (furnishing) query = query.eq('furnishing', furnishing)

  const featured = sp.get('featured')
  if (featured === 'true') query = query.eq('featured', true)

  const textSearch = sp.get('q')
  if (textSearch) query = query.textSearch('search_vector', textSearch, { type: 'websearch' })

  // Sort
  const sort = sp.get('sort') ?? 'newest'
  switch (sort) {
    case 'price_asc':   query = query.order('price', { ascending: true });  break
    case 'price_desc':  query = query.order('price', { ascending: false }); break
    case 'most_viewed': query = query.order('view_count', { ascending: false }); break
    default:            query = query.order('featured', { ascending: false }).order('created_at', { ascending: false })
  }

  query = query.range(from, to)

  const { data, count, error } = await query

  console.log('[/api/properties] rows:', data?.length ?? 0, '| count:', count, '| error:', error?.message ?? null)

  if (error) {
    console.error('[/api/properties] Supabase error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({
    data,
    count:       count ?? 0,
    page,
    limit,
    total_pages: Math.ceil((count ?? 0) / limit),
  })
}

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await request.json()

  const { data, error } = await supabase
    .from('properties')
    .insert({ ...body, owner_id: user.id, status: 'active' })
    .select()
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 })
  }

  return NextResponse.json(data, { status: 201 })
}
