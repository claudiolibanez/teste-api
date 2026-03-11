import { z } from 'zod'

export const payMethodSchema = z.enum([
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

export const movementTypeSchema = z.enum(['IN', 'OUT', 'REFUND', 'ADJUST'])

export const createFeePlanSchema = z.object({
  tenantId: z.string().uuid().optional(),
  name: z.string().min(1).max(120),
  description: z.string().max(255).optional(),
  active: z.boolean().optional(),
  validFrom: z.coerce.date().optional(),
  validTo: z.coerce.date().nullable().optional(),
})

export const updateFeePlanSchema = z
  .object({
    tenantId: z.string().uuid().optional(),
    name: z.string().min(1).max(120).optional(),
    description: z.string().max(255).nullable().optional(),
    active: z.boolean().optional(),
    validFrom: z.coerce.date().optional(),
    validTo: z.coerce.date().nullable().optional(),
  })
  .refine((payload) => Object.keys(payload).length > 0, {
    message: 'Pelo menos um campo deve ser informado para atualização.',
  })

export const createFeePolicySchema = z
  .object({
    tenantId: z.string().uuid().optional(),
    method: payMethodSchema,
    appliesTo: movementTypeSchema,
    percentBps: z.coerce.number().int().min(0).max(1_000_000).default(0),
    fixedAmount: z.coerce.number().min(0).default(0),
    minFee: z.coerce.number().min(0).default(0),
    maxFee: z.coerce.number().min(0).default(0),
    currency: z.string().trim().toUpperCase().length(3),
    validFrom: z.coerce.date().optional(),
    validTo: z.coerce.date().nullable().optional(),
    active: z.boolean().optional(),
    planId: z.string().uuid().optional(),
    accountId: z.string().uuid().optional(),
  })
  .refine((payload) => Boolean(payload.planId) !== Boolean(payload.accountId), {
    message: 'Informe somente planId ou accountId.',
    path: ['planId'],
  })

export const updateFeePolicySchema = z
  .object({
    tenantId: z.string().uuid().optional(),
    method: payMethodSchema.optional(),
    appliesTo: movementTypeSchema.optional(),
    percentBps: z.coerce.number().int().min(0).max(1_000_000).optional(),
    fixedAmount: z.coerce.number().min(0).optional(),
    minFee: z.coerce.number().min(0).optional(),
    maxFee: z.coerce.number().min(0).optional(),
    currency: z.string().trim().toUpperCase().length(3).optional(),
    validFrom: z.coerce.date().optional(),
    validTo: z.coerce.date().nullable().optional(),
    active: z.boolean().optional(),
    planId: z.string().uuid().nullable().optional(),
    accountId: z.string().uuid().nullable().optional(),
  })
  .refine((payload) => Object.keys(payload).length > 0, {
    message: 'Pelo menos um campo deve ser informado para atualização.',
  })
  .refine(
    (payload) =>
      payload.planId === undefined ||
      payload.accountId === undefined ||
      Boolean(payload.planId) !== Boolean(payload.accountId),
    {
      message: 'Informe somente planId ou accountId.',
      path: ['planId'],
    },
  )

export const listFeePoliciesQuerySchema = z.object({
  tenantId: z.string().uuid().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  method: payMethodSchema.optional(),
  appliesTo: movementTypeSchema.optional(),
  currency: z.string().trim().toUpperCase().length(3).optional(),
  planId: z.string().uuid().optional(),
  accountId: z.string().uuid().optional(),
  active: z.coerce.boolean().optional(),
})

export const byIdParamsSchema = z.object({
  id: z.string().uuid(),
})

export const setDefaultFeePlanSchema = z.object({
  tenantId: z.string().uuid().optional(),
  feePlanId: z.string().uuid(),
})

export const resolveEffectiveFeePolicyQuerySchema = z.object({
  tenantId: z.string().uuid().optional(),
  accountId: z.string().uuid(),
  method: payMethodSchema,
  appliesTo: movementTypeSchema,
  currency: z.string().trim().toUpperCase().length(3),
  at: z.coerce.date().optional(),
})

export const rejectFeePolicySchema = z.object({
  reason: z.string().trim().min(3).max(255),
})

export type RejectFeePolicyInput = z.infer<typeof rejectFeePolicySchema>

export type CreateFeePlanInput = z.infer<typeof createFeePlanSchema>
export type UpdateFeePlanInput = z.infer<typeof updateFeePlanSchema>
export type CreateFeePolicyInput = z.infer<typeof createFeePolicySchema>
export type UpdateFeePolicyInput = z.infer<typeof updateFeePolicySchema>
export type ListFeePoliciesQuery = z.infer<typeof listFeePoliciesQuerySchema>
export type SetDefaultFeePlanInput = z.infer<typeof setDefaultFeePlanSchema>
export type ResolveEffectiveFeePolicyQuery = z.infer<
  typeof resolveEffectiveFeePolicyQuerySchema
>
