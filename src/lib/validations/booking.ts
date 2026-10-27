import { z } from 'zod'

export const BookingRequestSchema = z.object({
  siteKey: z.string(),
  serviceId: z.string(),
  startTime: z.string().datetime(),
  customerName: z.string().min(2),
  customerPhone: z.string().min(5),
  customerEmail: z.string().email().optional(),
  address: z.string().optional(),
  message: z.string().optional(),
  consentGiven: z.boolean(),
})

export type BookingRequest = z.infer<typeof BookingRequestSchema>
