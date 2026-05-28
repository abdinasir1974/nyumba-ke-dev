import { NextResponse, type NextRequest } from 'next/server'
import { sendSms } from '@/lib/africastalking/sms'
import { createClient, createServiceClient } from '@/lib/supabase/server'
import type { SmsRequest } from '@/lib/types'

export async function POST(request: NextRequest) {
  // Only service-role or server-side callers should hit this endpoint
  const authHeader = request.headers.get('authorization')
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  const isServerCall = authHeader === `Bearer ${serviceKey}`

  if (!isServerCall) {
    // Allow authenticated users to send enquiry SMS
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
  }

  const body = await request.json() as SmsRequest

  if (!body.to || !body.message) {
    return NextResponse.json({ error: 'Missing to or message' }, { status: 400 })
  }

  try {
    const results = await sendSms({
      to:         body.to,
      message:    body.message,
      alert_type: body.alert_type,
    })

    // Log to DB
    const supabase = createServiceClient()
    const recipients = Array.isArray(body.to) ? body.to : [body.to]
    await supabase.from('sms_alerts').insert(
      recipients.map((phone, i) => ({
        phone_number:        phone,
        message:             body.message,
        alert_type:          body.alert_type,
        user_id:             body.user_id,
        status:              results[i]?.success ? 'sent' : 'failed',
        provider_message_id: results[i]?.messageId,
        cost_kes:            results[i]?.cost ? parseFloat(results[i].cost!.replace('KES ', '')) : null,
      }))
    ).throwOnError()

    return NextResponse.json({ results })
  } catch (err) {
    console.error('[/api/sms]', err)
    return NextResponse.json({ error: 'SMS send failed' }, { status: 502 })
  }
}
