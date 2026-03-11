import { z } from 'zod'

export const createPixChargeSchema = z.object({
  accountId: z.string().uuid(),
  amount: z.number().positive(),
  currency: z
    .string()
    .trim()
    .length(3)
    .transform((value) => value.toUpperCase())
    .default('BRL'),
  idempotencyKey: z.string().trim().min(1).max(120).optional(),
  merchantReference: z.string().trim().min(1).max(255).optional(),
  expiresAt: z.coerce.date().optional(),
})

export const pixChargeIdParamsSchema = z.object({
  id: z.string().uuid(),
})

export const pixChargeResponseSchema = z.object({
  id: z.string().uuid(),
  method: z.literal('PIX'),
  amount: z.number().positive(),
  currency: z.string().length(3),
  status: z.string().min(1),
  idempotencyKey: z.string().nullable(),
  merchantReference: z.string().nullable(),
  expiresAt: z.coerce.date().nullable(),
  pixEmv: z.string().nullable(),
  accountId: z.string().uuid(),
  tenantId: z.string().uuid(),
  createdAt: z.coerce.date(),
  paidAt: z.coerce.date().nullable(),
  canceledAt: z.coerce.date().nullable(),
})

export type CreatePixChargeInput = z.infer<typeof createPixChargeSchema>
export type PixChargeIdParams = z.infer<typeof pixChargeIdParamsSchema>
export type PixChargeResponse = z.infer<typeof pixChargeResponseSchema>
