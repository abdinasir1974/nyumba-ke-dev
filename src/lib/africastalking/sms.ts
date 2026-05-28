import { normalizeKenyanPhone } from '@/lib/constants/kenya'

// Africa's Talking SMS client (lazy-initialised to avoid import errors in browser bundles)
function getAT() {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const AfricasTalking = require('africastalking')
  const at = AfricasTalking({
    apiKey:   process.env.AFRICASTALKING_API_KEY!,
    username: process.env.AFRICASTALKING_USERNAME!,
  })
  return at.SMS
}

export interface SendSmsOptions {
  to:       string | string[]  // Kenyan phone numbers (any format)
  message:  string
  senderId?: string            // defaults to env AFRICASTALKING_SENDER_ID
}

export interface SmsResult {
  success:   boolean
  messageId: string | null
  cost:      string | null
  statusCode: number | null
}

export async function sendSms(options: SendSmsOptions): Promise<SmsResult[]> {
  const sms = getAT()

  const recipients = (Array.isArray(options.to) ? options.to : [options.to])
    .map(normalizeKenyanPhone)
    .map(n => `+${n}`)

  const response = await sms.send({
    to:      recipients,
    message: options.message,
    from:    options.senderId ?? process.env.AFRICASTALKING_SENDER_ID ?? 'NYUMBA_KE',
  })

  const entries = response?.SMSMessageData?.Recipients ?? []
  return entries.map((r: Record<string, unknown>) => ({
    success:    r.statusCode === 101,
    messageId:  r.messageId as string ?? null,
    cost:       r.cost as string ?? null,
    statusCode: r.statusCode as number ?? null,
  }))
}

// ─── Pre-built message templates ─────────────────────────────────────────────

export const SMS_TEMPLATES = {
  newEnquiry: (agentName: string, propertyTitle: string, senderName: string, phone: string) =>
    `Nyumba.ke: Hujambo ${agentName}, una uchunguzi mpya kwa ${propertyTitle} kutoka ${senderName} (${phone}). Jibu haraka!`,

  enquiryReply: (senderName: string, agentName: string, propertyTitle: string) =>
    `Nyumba.ke: Habari ${senderName}, ${agentName} amejibu uchunguzi wako wa ${propertyTitle}. Angalia barua pepe yako au app.`,

  viewingReminder: (name: string, date: string, propertyTitle: string) =>
    `Nyumba.ke: Ukumbusho - una kutembelea ${propertyTitle} kesho ${date}. Piga simu wakala kama una swali.`,

  priceAlert: (name: string, propertyTitle: string, newPrice: string) =>
    `Nyumba.ke: Bei imeshuka! ${propertyTitle} sasa ni ${newPrice}. Tazama kwenye Nyumba.ke`,

  newListing: (name: string, neighborhood: string, propertyType: string, price: string) =>
    `Nyumba.ke: ${propertyType} mpya huko ${neighborhood} kwa ${price}. Tembelea Nyumba.ke kuona picha na maelezo.`,

  mpesaConfirm: (name: string, amount: string, receiptNo: string, purpose: string) =>
    `Nyumba.ke: Malipo ya ${amount} yamefanikiwa (${receiptNo}) kwa ${purpose}. Asante kwa kutumia Nyumba.ke!`,
} as const
