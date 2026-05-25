import { createClient } from '@/lib/supabase/server'
import { NextResponse }  from 'next/server'

export async function POST(req: Request) {
  try {
    const supabase = await createClient()

    // ── 1. Verify user is authenticated ──────────────────────
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json(
        { error: 'You must be signed in to register as an agent.' },
        { status: 401 }
      )
    }

    // ── 2. Parse form data ────────────────────────────────────
    const fd                  = await req.formData()
    const full_name           = String(fd.get('full_name')           ?? '').trim()
    const email               = String(fd.get('email')               ?? '').trim()
    const phone               = String(fd.get('phone')               ?? '').trim()
    const whatsapp_number     = String(fd.get('whatsapp_number')     ?? '').trim()
    const agency_name         = String(fd.get('agency_name')         ?? '').trim()
    const county              = String(fd.get('county')              ?? '').trim()
    const sub_county          = String(fd.get('sub_county')          ?? '').trim()
    const bio                 = String(fd.get('bio')                 ?? '').trim()
    const earb_license_number = String(fd.get('earb_license_number') ?? '').trim()
    const earb_expiry_date    = String(fd.get('earb_expiry_date')    ?? '').trim()
    const mpesa_phone         = String(fd.get('mpesa_phone')         ?? '').trim()
    const is_diaspora_agent   = fd.get('is_diaspora_agent') === 'true'
    const subscription_plan   = String(fd.get('subscription_plan')   ?? 'starter')
    const certificate         = fd.get('certificate') as File | null

    // ── 3. Server-side validation ─────────────────────────────
    if (!full_name)           return NextResponse.json({ error: 'Full name is required.'           }, { status: 400 })
    if (!agency_name)         return NextResponse.json({ error: 'Agency name is required.'         }, { status: 400 })
    if (!county)              return NextResponse.json({ error: 'County is required.'              }, { status: 400 })
    if (!earb_license_number) return NextResponse.json({ error: 'EARB licence number is required.' }, { status: 400 })
    if (!mpesa_phone)         return NextResponse.json({ error: 'M-Pesa phone is required.'        }, { status: 400 })

    // ── 4. Check not already registered ──────────────────────
    const { data: existing } = await supabase
      .from('agents')
      .select('id')
      .eq('user_id', user.id)   // ← user_id not profile_id
      .maybeSingle()

    if (existing) {
      return NextResponse.json(
        { error: 'You are already registered as an agent.' },
        { status: 409 }
      )
    }

    // ── 5. Ensure user exists in public.users ─────────────────
    // (auth trigger may not have fired if user registered before
    //  the trigger was created)
    const { data: existingUser } = await supabase
      .from('users')
      .select('id')
      .eq('id', user.id)
      .maybeSingle()

    if (!existingUser) {
      const { error: userErr } = await supabase
        .from('users')
        .insert({
          id:        user.id,
          email:     user.email ?? email,
          full_name: full_name,
          phone:     phone || null,
          role:      'agent',
        })
      if (userErr) {
        console.error('Failed to create user record:', userErr)
        return NextResponse.json(
          { error: 'Failed to create user record: ' + userErr.message },
          { status: 500 }
        )
      }
    } else {
      // Update existing user with latest details
      await supabase
        .from('users')
        .update({
          full_name:        full_name,
          phone:            phone || null,
          whatsapp_number:  whatsapp_number || null,
          role:             'agent',
        })
        .eq('id', user.id)
    }

    // ── 6. Upload EARB certificate to Supabase Storage ───────
    let certificate_url: string | null = null

    if (certificate && certificate.size > 0) {
      const ext      = certificate.name.split('.').pop() ?? 'pdf'
      const filePath = `earb-certificates/${user.id}-${Date.now()}.${ext}`
      const buffer   = await certificate.arrayBuffer()

      const { error: uploadErr } = await supabase.storage
        .from('documents')
        .upload(filePath, buffer, {
          contentType: certificate.type,
          upsert:      false,
        })

      if (uploadErr) {
        // Non-fatal — log but continue without cert URL
        console.error('Certificate upload failed:', uploadErr.message)
      } else {
        const { data: { publicUrl } } = supabase.storage
          .from('documents')
          .getPublicUrl(filePath)
        certificate_url = publicUrl
      }
    }

    // ── 7. Insert agent record ────────────────────────────────
    const { data: agent, error: agentErr } = await supabase
      .from('agents')
      .insert({
        user_id:              user.id,       // ← correct column name
        agency_name:          agency_name,
        earb_license_number:  earb_license_number,
        earb_verified:        false,         // admin verifies manually
        earb_verified_at:     null,
        bio:                  bio || null,
        county:               county,
        sub_county:           sub_county || null,
        mpesa_phone:          mpesa_phone,
        whatsapp_number:      whatsapp_number || null,
        is_diaspora_agent:    is_diaspora_agent,
        subscription_plan:    subscription_plan,
        subscription_expires: null,          // set after payment
        verified:             false,         // admin activates
        rating:               0,
        total_reviews:        0,
      })
      .select('id')
      .single()

    if (agentErr) {
      console.error('Agent insert error:', agentErr)
      return NextResponse.json(
        { error: 'Registration failed: ' + agentErr.message },
        { status: 500 }
      )
    }

    // ── 8. Store certificate URL in title_deeds or agent notes─
    // If you have a separate certificates table, insert here.
    // For now we log it to the audit log.
    if (certificate_url) {
      await supabase.from('admin_audit_log').insert({
        admin_id:    user.id,
        action:      'earb_certificate_uploaded',
        target_id:   agent.id,
        target_type: 'agent',
        notes:       certificate_url,
      })
    }

    // ── 9. Log to admin audit trail ───────────────────────────
    await supabase.from('admin_audit_log').insert({
      admin_id:    user.id,
      action:      'agent_registration_submitted',
      target_id:   agent.id,
      target_type: 'agent',
      notes:       `${full_name} — ${agency_name} — EARB: ${earb_license_number} — Plan: ${subscription_plan}`,
    })

    return NextResponse.json(
      { success: true, agent_id: agent.id },
      { status: 201 }
    )

  } catch (err) {
    console.error('Unexpected error in agent registration:', err)
    return NextResponse.json(
      { error: 'An unexpected error occurred. Please try again.' },
      { status: 500 }
    )
  }
}
