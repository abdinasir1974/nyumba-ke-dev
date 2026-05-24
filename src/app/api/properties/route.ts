import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

const PROPERTY_SELECT = `
  id,
  title,
  listing_type,
  property_type,
  status,
  price_kes,
  rent_per_month_kes,
  rent_advance_months,
  deposit_amount_kes,
  county,
  sub_county,
  estate_name,
  address,
  nearest_landmark,
  bedrooms,
  bathrooms,
  car_spaces,
  house_size_sqm,
  plot_size_acres,
  title_deed_type,
  ardhisasa_verified,
  water_source,
  power_backup,
  security_features,
  has_servant_quarters,
  has_dsq,
  is_furnished,
  is_featured,
  latitude,
  longitude,
  whatsapp_contact,
  created_at,
  property_images (
    id,
    url,
    thumbnail_url,
    is_primary,
    sort_order
  ),
  agents (
    id,
    agency_name,
    mpesa_phone,
    whatsapp_number,
    verified,
    rating,
    users!agents_user_id_fkey (
      full_name,
      phone,
      avatar_url
    )
  )
`

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams

  const supabase = await createClient()

  const page  = Math.max(1, parseInt(sp.get('page')  ?? '1'))
  const limit = Math.min(50, parseInt(sp.get('limit') ?? '24'))
  const from  = (page - 1) * limit
  const to    = from + limit - 1

  let query = supabase
    .from('properties')
    .select(PROPERTY_SELECT, { count: 'exact' })
    .eq('status', 'active')

  // Filters
  const listingType = sp.get('listing_type')
  if (listingType) query = query.eq('listing_type', listingType)

  const propertyTypes = sp.getAll('property_type')
  if (propertyTypes.length) query = query.in('property_type', propertyTypes)

  const county = sp.get('county')
  if (county) query = query.ilike('county', `%${county}%`)

  const neighborhood = sp.get('neighborhood')
  if (neighborhood) query = query.ilike('estate_name', `%${neighborhood}%`)

  const priceCol = listingType === 'sale' ? 'price_kes' : 'rent_per_month_kes'
  const minPrice = sp.get('min_price')
  if (minPrice) query = query.gte(priceCol, parseInt(minPrice))

  const maxPrice = sp.get('max_price')
  if (maxPrice) query = query.lte(priceCol, parseInt(maxPrice))

  const minBeds = sp.get('min_bedrooms')
  if (minBeds) query = query.gte('bedrooms', parseInt(minBeds))

  const furnished = sp.get('furnishing')
  if (furnished === 'furnished') query = query.eq('is_furnished', true)

  const featured = sp.get('featured')
  if (featured === 'true') query = query.eq('is_featured', true)

  const verifiedTitleDeed = sp.get('ardhisasa_verified')
  if (verifiedTitleDeed === 'true') query = query.eq('ardhisasa_verified', true)

  const textSearch = sp.get('q')
  if (textSearch) query = query.textSearch('search_vector', textSearch, { type: 'websearch' })

  // Sort
  const sort = sp.get('sort') ?? 'newest'
  switch (sort) {
    case 'price_asc':  query = query.order(priceCol, { ascending: true });  break
    case 'price_desc': query = query.order(priceCol, { ascending: false }); break
    default:           query = query.order('is_featured', { ascending: false }).order('created_at', { ascending: false })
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

  // Only require title deed for sale listings
  if (body.listing_type === 'sale' && !body.title_deed_type) {
    return NextResponse.json(
      { error: 'Title deed type is required for sale listings' },
      { status: 400 }
    )
  }

  const { data, error } = await supabase
    .from('properties')
    .insert({ ...body, status: 'active' })
    .select()
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 })
  }

  return NextResponse.json(data, { status: 201 })
}
