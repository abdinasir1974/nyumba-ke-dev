import { NextResponse, type NextRequest } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase/server'

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 })
  }

  let formData: FormData
  try {
    formData = await request.formData()
  } catch {
    return NextResponse.json({ error: 'Invalid form data.' }, { status: 400 })
  }

  const str = (key: string) => (formData.get(key) as string | null)?.trim() ?? ''

  const full_name           = str('full_name')
  const email               = str('email')
  const phone               = str('phone')
  const whatsapp_number     = str('whatsapp_number')
  const agency_name         = str('agency_name')
  const county              = str('county')
  const sub_county          = str('sub_county')
  const bio                 = str('bio')
  const earb_license_number = str('earb_license_number')
  const earb_expiry_date    = str('earb_expiry_date')
  const mpesa_phone         = str('mpesa_phone')
  const is_diaspora_agent   = formData.get('is_diaspora_agent') === 'true'
  const subscription_plan   = str('subscription_plan') || 'starter'
  const certificate         = formData.get('certificate') as File | null

  if (!full_name)           return NextResponse.json({ error: 'Full name is required.' },             { status: 400 })
  if (!email)               return NextResponse.json({ error: 'Email address is required.' },         { status: 400 })
  if (!agency_name)         return NextResponse.json({ error: 'Agency name is required.' },           { status: 400 })
  if (!county)              return NextResponse.json({ error: 'County is required.' },                { status: 400 })
  if (!earb_license_number) return NextResponse.json({ error: 'EARB licence number is required.' },  { status: 400 })
  if (!earb_expiry_date)    return NextResponse.json({ error: 'EARB expiry date is required.' },      { status: 400 })
  if (!mpesa_phone)         return NextResponse.json({ error: 'M-Pesa phone is required.' },         { status: 400 })
  if (!certificate || certificate.size === 0)
    return NextResponse.json({ error: 'EARB certificate file is required.' }, { status: 400 })

  const service = createServiceClient()

  // Upsert profile — update name, phone, and flip is_agent flag
  const { error: profileError } = await service
    .from('profiles')
    .upsert(
      { id: user.id, full_name, phone_number: phone, is_agent: true },
      { onConflict: 'id' }
    )
  if (profileError) {
    return NextResponse.json({ error: 'Failed to update profile.' }, { status: 500 })
  }

  // Upload EARB certificate to private bucket using service-role client
  const ext      = certificate.name.split('.').pop() ?? 'pdf'
  const certPath = `${user.id}/earb-${Date.now()}.${ext}`
  const certBuf  = await certificate.arrayBuffer()

  const { error: uploadError } = await service.storage
    .from('earb-certificates')
    .upload(certPath, certBuf, { contentType: certificate.type, upsert: true })

  // Store the storage path; generate signed URLs on demand for admin review
  const earb_certificate_url = uploadError ? null : certPath

  // Insert agent row
  const { data: agent, error: insertError } = await service
    .from('agents')
    .insert({
      profile_id:           user.id,
      agency_name,
      county,
      sub_county:           sub_county   || null,
      bio:                  bio           || null,
      earb_license_number,
      earb_expiry_date:     earb_expiry_date || null,
      earb_certificate_url,
      whatsapp_number:      whatsapp_number || null,
      mpesa_phone,
      is_diaspora_agent,
      subscription_plan,
      verified_agent:       false,
      earb_verified:        false,
    })
    .select()
    .single()

  if (insertError) {
    if (insertError.code === '23505') {
      return NextResponse.json({ error: 'That EARB licence number is already registered.' }, { status: 409 })
    }
    return NextResponse.json({ error: insertError.message }, { status: 400 })
  }

  // Admin notification via Resend — non-fatal if it fails
  const resendKey  = process.env.RESEND_API_KEY
  const adminEmail = process.env.ADMIN_EMAIL ?? 'admin@nyumba.ke'
  const appUrl     = process.env.NEXT_PUBLIC_APP_URL ?? 'https://nyumba.ke'

  if (resendKey) {
    try {
      await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization:  `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from:    'Nyumba.ke <noreply@nyumba.ke>',
          to:      [adminEmail],
          subject: `New Agent Registration — ${agency_name}`,
          html: `
            <h2 style="color:#265C3E">New Agent Registration</h2>
            <table style="border-collapse:collapse;font-family:sans-serif;font-size:14px">
              <tr><td style="padding:4px 12px 4px 0;color:#78716C">Name</td><td><strong>${full_name}</strong></td></tr>
              <tr><td style="padding:4px 12px 4px 0;color:#78716C">Email</td><td>${email}</td></tr>
              <tr><td style="padding:4px 12px 4px 0;color:#78716C">Phone</td><td>${phone}</td></tr>
              <tr><td style="padding:4px 12px 4px 0;color:#78716C">Agency</td><td>${agency_name}</td></tr>
              <tr><td style="padding:4px 12px 4px 0;color:#78716C">County</td><td>${county}${sub_county ? `, ${sub_county}` : ''}</td></tr>
              <tr><td style="padding:4px 12px 4px 0;color:#78716C">EARB Licence</td><td>${earb_license_number} (expires ${earb_expiry_date})</td></tr>
              <tr><td style="padding:4px 12px 4px 0;color:#78716C">M-Pesa</td><td>${mpesa_phone}</td></tr>
              <tr><td style="padding:4px 12px 4px 0;color:#78716C">Plan</td><td>${subscription_plan}</td></tr>
              <tr><td style="padding:4px 12px 4px 0;color:#78716C">Diaspora</td><td>${is_diaspora_agent ? 'Yes' : 'No'}</td></tr>
            </table>
            <p style="margin-top:20px">
              <a href="${appUrl}/dashboard" style="background:#265C3E;color:white;padding:10px 20px;border-radius:8px;text-decoration:none;font-size:14px">
                Review in Admin Dashboard →
              </a>
            </p>
          `,
        }),
      })
    } catch {
      console.error('[agents/register] Failed to send admin notification email')
    }
  }

  return NextResponse.json({ agent }, { status: 201 })
}
