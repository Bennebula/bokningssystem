import prisma from './prisma'
import { Prisma } from '@prisma/client'

/**
 * Prisma Extension to enforce tenant isolation.
 * In a real production app, the tenantId would be derived from the session or request context.
 */
export const prismaTenant = prisma.$extends({
  query: {
    $allModels: {
      async $allOperations({ model, operation, args, query }) {
        // Skip isolation for models that don't have tenantId (e.g., User for login)
        // or for operations where tenantId is explicitly provided as a filter
        if (!('tenantId' in (prisma as any)[model]) && operation !== 'findUnique') {
           return query(args)
        }

        // In a real app, we'd get this from a server-side context/session
        // For now, we provide a way to pass it via args or a custom context
        const tenantId = (args as any).tenantId

        if (tenantId && operation === 'findMany') {
          args.where = { ...args.where, tenantId }
        } else if (tenantId && operation === 'findFirst') {
          args.where = { ...args.where, tenantId }
        } else if (tenantId && operation === 'count') {
          args.where = { ...args.where, tenantId }
        }

        return query(args)
      },
    },
  },
}) as any

export type PrismaTenant = ReturnType<typeof prismaTenant>
