import { z } from 'zod'

export const pixKeyTypeSchema = z.enum([
  'CPF',
  'CNPJ',
  'EMAIL',
  'PHONE',
  'RANDOM',
])

export const pixKeyStatusSchema = z.enum([
  'ACTIVE',
  'INACTIVE',
  'BLOCKED',
  'PENDING',
])

export const createPixKeySchema = z.object({
  accountId: z.string().uuid(),
  type: pixKeyTypeSchema,
  value: z.string().trim().min(1).max(255),
})

export const pixKeyIdParamsSchema = z.object({
  id: z.string().uuid(),
})

export const pixKeyResponseSchema = z.object({
  id: z.string().uuid(),
  accountId: z.string().uuid(),
  tenantId: z.string().uuid(),
  type: pixKeyTypeSchema,
  value: z.string().min(1),
  status: pixKeyStatusSchema,
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
})

export const pixKeysResponseSchema = z.array(pixKeyResponseSchema)

export type CreatePixKeyInput = z.infer<typeof createPixKeySchema>
export type PixKeyIdParams = z.infer<typeof pixKeyIdParamsSchema>
export type PixKeyResponse = z.infer<typeof pixKeyResponseSchema>
