import { NextResponse, type NextRequest } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase/server'

export async function POST(request: NextRequest) {
  // Resolve the authenticated user from the session cookie — never trust the request body
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()

  if (authError || !user) {
    return NextResponse.json({ error: 'You must be signed in to register as an agent.' }, { status: 401 })
  }

  let body: Record<string, unknown>
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }

  const earb_license_number = (body.earb_license_number as string | undefined)?.trim()
  const agency_name         = (body.agency_name         as string | undefined)?.trim()
  const county              = (body.county              as string | undefined)?.trim()
  const mpesa_phone         = (body.mpesa_phone         as string | undefined)?.trim()

  if (!earb_license_number) return NextResponse.json({ error: 'EARB licence number is required.' }, { status: 400 })
  if (!agency_name)         return NextResponse.json({ error: 'Agency name is required.' },         { status: 400 })
  if (!county)              return NextResponse.json({ error: 'County is required.' },               { status: 400 })
  if (!mpesa_phone)         return NextResponse.json({ error: 'M-Pesa phone number is required.' }, { status: 400 })

  // Use the service-role client so the insert bypasses RLS
  const service = createServiceClient()

  // Ensure a profile row exists for this user (created by trigger on signup, but guard against edge cases)
  const { error: profileError } = await service
    .from('profiles')
    .upsert({ id: user.id }, { onConflict: 'id', ignoreDuplicates: true })

  if (profileError) {
    return NextResponse.json({ error: 'Failed to prepare user profile.' }, { status: 500 })
  }

  // agents table: user_id (FK → profiles.id, renamed by migration 006), earb_license_number, agency_name, county, mpesa_phone, verified
  const { data: agent, error: insertError } = await service
    .from('agents')
    .insert({
      user_id:             user.id,
      earb_license_number,
      agency_name,
      county,
      mpesa_phone,
      verified:            false,
    })
    .select()
    .single()

  if (insertError) {
    // Duplicate EARB licence returns a unique-constraint violation
    if (insertError.code === '23505') {
      return NextResponse.json({ error: 'That EARB licence number is already registered.' }, { status: 409 })
    }
    return NextResponse.json({ error: insertError.message }, { status: 400 })
  }

  return NextResponse.json({ agent }, { status: 201 })
}
