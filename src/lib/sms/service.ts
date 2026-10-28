import prisma from '@/lib/prisma'
import { getSmsProvider, SmsOptions } from './provider'

export async function sendBookingSms(options: SmsOptions) {
  const provider = getSmsProvider()
  const result = await provider.sendSms(options)

  // Log to DB
  await prisma.smsLog.create({
    data: {
      tenantId: options.tenantId,
      bookingId: options.bookingId,
      type: options.type as any, // Maps to DB Enum
      status: result.success ? 'SENT' : 'FAILED',
      providerId: result.providerId,
    },
  })

  return result
}

/**
 * Helper to format phone numbers to +46 format
 */
export function normalizeSwedishPhone(phone: string): string {
  let cleaned = phone.replace(/\s+/g, '')

  if (cleaned.startsWith('0')) {
    cleaned = '+46' + cleaned.substring(1)
  } else if (cleaned.startsWith('46')) {
    cleaned = '+' + cleaned
  } else if (!cleaned.startsWith('+')) {
    // Fallback or error
    return cleaned
  }

  return cleaned
}
