import { z } from 'zod'

export const movementTypeSchema = z.enum(['IN', 'OUT', 'REFUND', 'ADJUST'])
export const movementStatusSchema = z.enum([
  'PENDING',
  'AUTHORIZED',
  'SETTLED',
  'FAILED',
  'CANCELED',
])
export const movementMethodSchema = z.enum([
  'PIX',
  'BANK_SLIP',
  'CARD',
  'TED',
  'DOC',
  'WIRE',
  'INTRALEDGER',
  'INTERNAL',
  'MANUAL',
])

export const listMovementsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: movementStatusSchema.optional(),
  method: movementMethodSchema.optional(),
  type: movementTypeSchema.optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
})

export const movementResponseSchema = z.object({
  id: z.string().uuid(),
  type: movementTypeSchema,
  method: movementMethodSchema,
  amount: z.number(),
  feeAmount: z.number(),
  netAmount: z.number(),
  currency: z.string().length(3),
  status: movementStatusSchema,
  occurredAt: z.coerce.date(),
  chargeId: z.string().uuid().nullable(),
  idempotencyKey: z.string().nullable(),
  createdAt: z.coerce.date(),
})

export const listMovementsResponseSchema = z.object({
  movements: z.array(movementResponseSchema),
  total: z.number().int().min(0),
})

export type ListMovementsQuery = z.infer<typeof listMovementsQuerySchema>
export type MovementResponse = z.infer<typeof movementResponseSchema>
export type ListMovementsResponse = z.infer<typeof listMovementsResponseSchema>
