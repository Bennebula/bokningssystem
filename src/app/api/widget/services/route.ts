import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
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

    if (!tenant) {
      return NextResponse.json({ error: 'Invalid siteKey' }, { status: 404 })
    }

    const response = {
      tenant: {
        name: tenant.name,
        primaryColor: tenant.primaryColor,
        timezone: tenant.timezone,
      },
      services: tenant.services.map((s) => ({
        id: s.id,
        name: s.name,
        duration: s.durationMin,
      })),
    }

    return NextResponse.json(response, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      },
    })
  } catch (error) {
    console.error('[SERVICES_GET]', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
