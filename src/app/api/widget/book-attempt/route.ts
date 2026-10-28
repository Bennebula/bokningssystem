import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const { siteKey, customerName, customerPhone, customerEmail, startTime } = body

    const tenant = await prisma.tenant.findUnique({
      where: { siteKey },
    })

    if (!tenant) return NextResponse.json({ error: 'Invalid site key' }, { status: 400 })

    // Create or update booking attempt
    await prisma.bookingAttempt.upsert({
      where: { id: (body.attemptId || 'temp') }, // In a real app, use a session-based ID
      update: {
        customerName,
        customerPhone,
        customerEmail,
        selectedTime: startTime ? new Date(startTime) : null,
        updatedAt: new Date(),
      },
      create: {
        tenantId: tenant.id,
        customerName,
        customerPhone,
        customerEmail,
        selectedTime: startTime ? new Date(startTime) : null,
        status: 'ONGOING',
      },
    })

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('[ATTEMPT_ERROR]', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
