import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const siteKey = searchParams.get('siteKey')

  if (!siteKey) {
    return NextResponse.json({ error: 'Missing siteKey' }, { status: 400 })
  }

  try {
    const tenant = await prisma.tenant.findUnique({
      where: { siteKey },
      include: {
        services: {
          where: { isActive: true },
          orderBy: { createdAt: 'asc' },
        },
      },
    })

    if (!tenant) return NextResponse.json({ error: 'Invalid site key' }, { status: 400 })

    return NextResponse.json({
      tenant: {
        name: tenant.name,
        primaryColor: tenant.primaryColor,
        logoUrl: tenant.logoUrl,
      },
      services: tenant.services,
    })
  } catch (error: any) {
    console.error('[SERVICES_ERROR]', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
