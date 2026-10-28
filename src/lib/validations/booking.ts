import { z } from 'zod'

export const BookingRequestSchema = z.object({
  siteKey: z.string(),
  serviceId: z.string(),
  startTime: z.string().datetime(),
  customerName: z.string().min(2).max(100),
  customerPhone: z.string().min(5).max(20),
  customerEmail: z.string().email().max(255).optional(),
  address: z.string().max(500).optional(),
  message: z.string().max(1000).optional(),
  consentGiven: z.boolean(),
  // Honeypot fields (should be empty)
  email_confirm: z.string().optional(),
  website_url: z.string().optional(),
})

export type BookingRequest = z.infer<typeof BookingRequestSchema>
