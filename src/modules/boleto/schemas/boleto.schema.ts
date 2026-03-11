import { z } from 'zod'

export const boletoStatusSchema = z.enum([
  'NEW',
  'ACTIVE',
  'PAID',
  'EXPIRED',
  'CANCELED',
])

export const createBoletoSchema = z.object({
  amount: z.number().positive(),
  currency: z
    .string()
    .trim()
    .length(3)
    .transform((value) => value.toUpperCase())
    .default('BRL'),
  merchantReference: z.string().trim().min(1).max(255).optional(),
  idempotencyKey: z.string().trim().min(1).max(120).optional(),
  expiresAt: z.coerce.date().optional(),
})

export const listBoletosQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: boletoStatusSchema.optional(),
})

export const boletoIdParamsSchema = z.object({
  id: z.string().uuid(),
})

export const boletoResponseSchema = z.object({
  id: z.string().uuid(),
  method: z.literal('BANK_SLIP'),
  amount: z.number().positive(),
  currency: z.string().length(3),
  status: boletoStatusSchema,
  merchantReference: z.string().nullable(),
  idempotencyKey: z.string().nullable(),
  expiresAt: z.coerce.date().nullable(),
  paidAt: z.coerce.date().nullable(),
  canceledAt: z.coerce.date().nullable(),
  accountId: z.string().uuid(),
  tenantId: z.string().uuid(),
  createdAt: z.coerce.date(),
})

export type CreateBoletoInput = z.infer<typeof createBoletoSchema>
export type ListBoletosQuery = z.infer<typeof listBoletosQuerySchema>
