import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  // Clear existing data
  await prisma.chatMessage.deleteMany()
  await prisma.chatConversation.deleteMany()
  await prisma.smsLog.deleteMany()
  await prisma.booking.deleteMany()
  await prisma.customer.deleteMany()
  await prisma.bookingAttempt.deleteMany()
  await prisma.knowledgeEntry.deleteMany()
  await prisma.availabilityException.deleteMany()
  await prisma.weeklyAvailability.deleteMany()
  await prisma.service.deleteMany()
  await prisma.user.deleteMany()
  await prisma.tenant.deleteMany()

  // 1. Platform Admin
  const adminPassword = await bcrypt.hash(process.env.PLATFORM_ADMIN_PASSWORD || 'password123', 10)
  await prisma.user.create({
    data: {
      email: process.env.PLATFORM_ADMIN_EMAIL || 'admin@example.com',
      password: adminPassword,
      role: 'PLATFORM_ADMIN',
    },
  })

  // 2. HMS Snickeri AB
  const hms = await prisma.tenant.create({
    data: {
      name: 'HMS Snickeri AB',
      slug: 'hms-snickeri',
      siteKey: 'hms_site_key_123',
      allowedDomains: ['localhost', 'hms-snickeri.se'],
      primaryColor: '#D2B48C', // Tan/Wood color
    },
  })

  const hmsPassword = await bcrypt.hash('husam123', 10)
  await prisma.user.create({
    data: {
      email: 'husam@hms-snickeri.se',
      password: hmsPassword,
      role: 'TENANT_OWNER',
      tenantId: hms.id,
    },
  })

  await prisma.service.create({
    data: {
      tenantId: hms.id,
      name: 'Kostnadsfri offert',
      description: 'Vi kommer ut och tittar på ditt projekt och ger ett prisförslag.',
      durationMin: 60,
      bufferBeforeInt: 30,
      bufferAfterInt: 30,
    },
  })

  // Mon-Fri 08:00 - 16:00
  for (let i = 1; i <= 5; i++) {
    await prisma.weeklyAvailability.create({
      data: {
        tenantId: hms.id,
        dayOfWeek: i,
        startTime: '08:00',
        endTime: '16:00',
      },
    })
  }

  await prisma.knowledgeEntry.create({
    data: {
      tenantId: hms.id,
      title: 'Om HMS Snickeri',
      content: 'HMS Snickeri AB är specialister på platsbyggda möbler och högkvalitativa snickeriarbeten i Östra Grevie, Vellinge.',
    },
  })

  // 3. Test Tenant for isolation testing
  const testTenant = await prisma.tenant.create({
    data: {
      name: 'Test Company',
      slug: 'test-company',
      siteKey: 'test_site_key_456',
      allowedDomains: ['localhost'],
    },
  })

  await prisma.user.create({
    data: {
      email: 'test@test.com',
      password: await bcrypt.hash('test123', 10),
      role: 'TENANT_OWNER',
      tenantId: testTenant.id,
    },
  })

  console.log('Seed completed successfully')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
