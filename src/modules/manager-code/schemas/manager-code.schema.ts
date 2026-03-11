import { z } from 'zod'

export const createManagerCodeSchema = z.object({
  maxUsers: z.coerce.number().int().positive().optional(),
  isUnlimited: z.coerce.boolean().optional(),
  validFrom: z.coerce.date().optional(),
  validTo: z.coerce.date().nullable().optional(),
})

export const listManagerCodesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(['ACTIVE', 'INACTIVE', 'EXPIRED', 'REVOKED']).optional(),
})

export const managerCodeByIdParamsSchema = z.object({
  id: z.string().uuid(),
})

export type CreateManagerCodeInput = z.infer<typeof createManagerCodeSchema>
export type ListManagerCodesQuery = z.infer<typeof listManagerCodesQuerySchema>
