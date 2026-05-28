import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function POST(req: Request) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    const body = await req.json()
    const { property_id, agent_id, contact_phone, message, viewing_date } = body

    if (!property_id)   return NextResponse.json({ error: 'property_id is required' }, { status: 400 })
    if (!agent_id)      return NextResponse.json({ error: 'agent_id is required' },    { status: 400 })
    if (!contact_phone) return NextResponse.json({ error: 'Phone number is required' }, { status: 400 })
    if (!message)       return NextResponse.json({ error: 'Message is required' },      { status: 400 })

    const { data, error } = await supabase
      .from('enquiries')
      .insert({
        property_id,
        agent_id,
        user_id:      user?.id ?? null,
        contact_phone,
        message,
        viewing_date: viewing_date || null,
        status:       'new',
      })
      .select('id')
      .single()

    if (error) {
      console.error('Enquiry insert error:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true, enquiry_id: data.id })
  } catch (err) {
    console.error('Enquiry error:', err)
    return NextResponse.json({ error: 'Failed to send enquiry' }, { status: 500 })
  }
}
