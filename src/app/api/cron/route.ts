import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { add } from 'date-fns'
import { sendBookingSms } from '@/lib/sms/service'

export async function GET(req: Request) {
  const authHeader = req.headers.get('Authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const tomorrow = add(new Date(), { days: 1 })
    const bookingsToRemind = await prisma.booking.findMany({
      where: {
        startTime: {
          gte: tomorrow,
          lte: add(tomorrow, { hours: 24 }),
        },
        status: 'CONFIRMED',
      },
      include: { tenant: true },
    })

    for (const b of bookingsToRemind) {
      await sendBookingSms({
        to: b.customerPhone,
        message: `Påminnelse: Din tid hos ${b.tenant.name} är imorgon kl ${b.startTime.toLocaleTimeString('sv-SE')}.`,
        tenantId: b.tenantId,
        bookingId: b.id,
        type: 'REMINDER',
      })
    }

    const cleanupDate = add(new Date(), { days: -90 })
    await prisma.bookingAttempt.deleteMany({
      where: {
        status: 'ABANDONED',
        updatedAt: { lt: cleanupDate },
      },
    })

    return NextResponse.json({ success: true, reminded: bookingsToRemind.length })
  } catch (error: any) {
    console.error('[CRON_ERROR]', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
