import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getAvailableSlots } from '@/lib/availability'

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const siteKey = searchParams.get('siteKey')
  const serviceId = searchParams.get('serviceId')
  const start = searchParams.get('start')
  const end = searchParams.get('end')

  if (!siteKey || !serviceId || !start || !end) {
    return NextResponse.json({ error: 'Missing required parameters' }, { status: 400 })
  }

  try {
    const tenant = await prisma.tenant.findUnique({ where: { siteKey } })
    if (!tenant) return NextResponse.json({ error: 'Invalid site key' }, { status: 400 })

    const origin = req.headers.get('origin')
    if (!origin) {
      return NextResponse.json({ error: 'Origin header is required' }, { status: 403 })
    }

    const originUrl = new URL(origin)
    const host = originUrl.hostname
    const isAllowed = tenant.allowedDomains.some(domain =>
      host === domain || host.endsWith(`.${domain}`)
    )

    if (!isAllowed) {
      return NextResponse.json({ error: 'Origin not allowed' }, { status: 403 })
    }

    const slots = await getAvailableSlots(
      {
        tenantId: tenant.id,
        serviceId,
        dateRange: { start: new Date(start), end: new Date(end) },
      },
      prisma
    )

    return NextResponse.json(slots, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      },
    })
  } catch (error: any) {
    console.error('[SLOTS_ERROR]', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
