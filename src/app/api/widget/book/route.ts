import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { BookingRequestSchema } from '@/lib/validations/booking'
import { add } from 'date-fns'

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const validated = BookingRequestSchema.parse(body)

    // 1. Resolve Tenant by siteKey
    const tenant = await prisma.tenant.findUnique({
      where: { siteKey: validated.siteKey },
    })

    if (!tenant) {
      return NextResponse.json({ error: 'Invalid site key' }, { status: 400 })
    }

    // 2. Resolve Service
    const service = await prisma.service.findUnique({
      where: { id: validated.serviceId },
    })

    if (!service || service.tenantId !== tenant.id || !service.isActive) {
      return NextResponse.json({ error: 'Invalid or inactive service' }, { status: 400 })
    }

    const startTime = new Date(validated.startTime)
    const endTime = add(startTime, { minutes: service.durationMin })

    // 3. Transactional Double-Booking Protection
    return await prisma.$transaction(async (tx) => {
      // Check for any overlapping bookings (including buffers)
      const overlap = await tx.booking.findFirst({
        where: {
          tenantId: tenant.id,
          status: { not: 'CANCELLED' },
          OR: [
            {
              startTime: { lt: endTime },
              endTime: { gt: startTime },
            },
          ],
        },
      })

      if (overlap) {
        return NextResponse.json({ error: 'The selected time is no longer available' }, { status: 409 })
      }

      // 4. Create Customer (Upsert by phone)
      const customer = await tx.customer.upsert({
        where: {
          tenantId_phone: {
            tenantId: tenant.id,
            phone: validated.customerPhone,
          },
        },
        update: {
          name: validated.customerName,
          email: validated.customerEmail,
        },
        create: {
          tenantId: tenant.id,
          name: validated.customerName,
          phone: validated.customerPhone,
          email: validated.customerEmail,
          status: 'NEW',
        },
      })

      // 5. Create Booking
      const booking = await tx.booking.create({
        data: {
          tenantId: tenant.id,
          serviceId: service.id,
          startTime,
          endTime,
          customerName: validated.customerName,
          customerPhone: validated.customerPhone,
          customerEmail: validated.customerEmail,
          address: validated.address,
          message: validated.message,
          consentGiven: validated.consentGiven,
          customerId: customer.id,
        },
      })

      return NextResponse.json({ success: true, bookingId: booking.id }, { status: 201 })
    })
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return NextResponse.json({ error: 'Validation failed', details: error.errors }, { status: 400 })
    }
    console.error('[BOOKING_ERROR]', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
