import { NextResponse, type NextRequest } from 'next/server'
import { parseMpesaCallback, type MpesaCallbackBody } from '@/lib/mpesa/daraja'
import { createServiceClient } from '@/lib/supabase/server'
import { sendSms, SMS_TEMPLATES } from '@/lib/africastalking/sms'

export async function POST(request: NextRequest) {
  const body = await request.json() as MpesaCallbackBody
  const parsed = parseMpesaCallback(body)

  const supabase = createServiceClient()

  const status = parsed.resultCode === 0 ? 'completed' : 'failed'

  const { data: transaction } = await supabase
    .from('mpesa_transactions')
    .update({
      status,
      result_code:          parsed.resultCode,
      result_desc:          parsed.resultDesc,
      mpesa_receipt_number: parsed.mpesaReceiptNumber,
    })
    .eq('checkout_request_id', parsed.checkoutRequestId)
    .select('*, user:profiles(full_name, phone)')
    .single()

  // Send SMS confirmation on success
  if (status === 'completed' && transaction && parsed.amount && parsed.mpesaReceiptNumber) {
    const userName   = (transaction.user as { full_name: string })?.full_name ?? 'Customer'
    const userPhone  = (transaction.user as { phone: string })?.phone ?? transaction.phone_number

    if (userPhone) {
      await sendSms({
        to:         userPhone,
        message:    SMS_TEMPLATES.mpesaConfirm(
          userName,
          `KES ${parsed.amount?.toLocaleString() ?? '—'}`,
          parsed.mpesaReceiptNumber,
          transaction.transaction_type,
        ),
        alert_type: 'mpesa_confirm',
        user_id:    transaction.user_id ?? undefined,
      }).catch(console.error)
    }
  }

  return NextResponse.json({ ResultCode: 0, ResultDesc: 'Accepted' })
}
