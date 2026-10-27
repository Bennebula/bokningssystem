import { add, differenceInMinutes, isAfter, isBefore, parse } from 'date-fns'
import { tz } from '@date-fns/tz'
import { Service, WeeklyAvailability, AvailabilityException, Booking } from '@prisma/client'

interface Slot {
  start: Date
  end: Date
}

export interface GetAvailableSlotsArgs {
  tenantId: string
  serviceId: string
  dateRange: { start: Date; end: Date }
  minLeadTimeHours?: number
  maxLeadTimeDays?: number
  intervalMinutes?: number
}

/**
 * Core logic for calculating available time slots.
 */
export async function getAvailableSlots(
  args: GetAvailableSlotsArgs,
  prisma: any // Use the Prisma client
): Promise<Slot[]> {
  const {
    tenantId,
    serviceId,
    dateRange,
    minLeadTimeHours = 12,
    maxLeadTimeDays = 60,
    intervalMinutes = 30,
  } = args

  // 1. Fetch service details
  const service = await prisma.service.findUnique({ where: { id: serviceId } })
  if (!service) throw new Error('Service not found')

  const duration = service.durationMin
  const bufferBefore = service.bufferBeforeInt
  const bufferAfter = service.bufferAfterInt

  // 2. Fetch availability and bookings
  const [weekly, exceptions, bookings] = await Promise.all([
    prisma.weeklyAvailability.findMany({ where: { tenantId } }),
    prisma.availabilityException.findMany({ where: { tenantId } }),
    prisma.booking.findMany({
      where: {
        tenantId,
        startTime: { gte: dateRange.start, lte: dateRange.end },
        status: { not: 'CANCELLED' },
      },
    }),
  ])

  const slots: Slot[] = []
  const now = new Date()
  const minLeadTime = add(now, { hours: minLeadTimeHours })
  const maxLeadTime = add(now, { days: maxLeadTimeDays })

  // 3. Iterate through each day in range
  let currentDay = new Date(dateRange.start)
  while (isBefore(currentDay, dateRange.end)) {
    const dayOfWeek = currentDay.getDay()
    const dayAvailability = weekly.filter((w: WeeklyAvailability) => w.dayOfWeek === dayOfWeek)

    for (const avail of dayAvailability) {
      // Handle timezone: convert HH:mm to Date objects for the current day
      const start = parse(avail.startTime, 'HH:mm', currentDay)
      const end = parse(avail.endTime, 'HH:mm', currentDay)

      // Generate possible slots
      let slotStart = start
      while (isBefore(slotStart, end)) {
        const slotEnd = add(slotStart, { minutes: duration })

        // Check constraints
        if (isAfter(slotStart, minLeadTime) && isBefore(slotStart, maxLeadTime)) {
          const isAvailable = await checkSlotAvailability(
            slotStart,
            slotEnd,
            exceptions,
            bookings,
            bufferBefore,
            bufferAfter
          )
          if (isAvailable) {
            slots.push({ start: slotStart, end: slotEnd })
          }
        }
        slotStart = add(slotStart, { minutes: intervalMinutes })
      }
    }
    currentDay = add(currentDay, { days: 1 })
  }

  return slots
}

async function checkSlotAvailability(
  start: Date,
  end: Date,
  exceptions: AvailabilityException[],
  bookings: Booking[],
  bufferBefore: number,
  bufferAfter: number
): Promise<boolean> {
  // 1. Check Availability Exceptions
  for (const ex of exceptions) {
    const exStart = ex.startDate
    const exEnd = ex.endDate || ex.startDate

    if (isBefore(start, exEnd) && isAfter(end, exStart)) {
      if (ex.type === 'UNAVAILABLE') return false
      if (ex.type === 'EXTRA_AVAILABLE') {
        // In a real app, we'd check if the slot fits within the a specific exception window
      }
    }
  }

  // 2. Check Bookings (including buffers)
  for (const b of bookings) {
    const bStartWithBuffer = add(b.startTime, { minutes: -bufferBefore })
    const bEndWithBuffer = add(b.endTime, { minutes: bufferAfter })

    if (isBefore(start, bEndWithBuffer) && isAfter(end, bStartWithBuffer)) {
      return false
    }
  }

  return true
}
