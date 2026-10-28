import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const authHeader = req.headers.get('Authorization')

    if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { tenantId, customerId } = body

    if (!tenantId || !customerId) {
      return NextResponse.json({ error: 'Missing parameters' }, { status: 400 })
    }

    await prisma.$transaction([
      prisma.customer.update({
        where: { id: customerId },
        data: {
          name: 'ANONYMIZED',
          email: null,
          phone: '000-000-0000',
          notes: 'GDPR Anonymized',
        },
      }),
      prisma.booking.updateMany({
        where: { customerId },
        data: {
          customerName: 'ANONYMIZED',
          customerPhone: '000-000-0000',
          customerEmail: null,
          address: null,
        },
      }),
    ])

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('[GDPR_ERROR]', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
