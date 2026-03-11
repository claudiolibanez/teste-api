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
export const commissionBaseSchema = z.enum(['FEE', 'GROSS', 'NET'])

export const createComissionPlanSchema = z.object({
  tenantId: z.string().uuid().optional(),
  name: z.string().min(1).max(120),
  description: z.string().max(255).optional(),
  active: z.boolean().optional(),
  validFrom: z.coerce.date().optional(),
  validTo: z.coerce.date().nullable().optional(),
})

export const updateComissionPlanSchema = z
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

export const createComissionPolicySchema = z
  .object({
    tenantId: z.string().uuid().optional(),
    method: payMethodSchema,
    appliesTo: movementTypeSchema,
    base: commissionBaseSchema.default('FEE'),
    percentBps: z.coerce.number().int().min(0).max(1_000_000).default(0),
    fixedAmount: z.coerce.number().min(0).default(0),
    minCommission: z.coerce.number().min(0).default(0),
    maxCommission: z.coerce.number().min(0).default(0),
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

export const updateComissionPolicySchema = z
  .object({
    tenantId: z.string().uuid().optional(),
    method: payMethodSchema.optional(),
    appliesTo: movementTypeSchema.optional(),
    base: commissionBaseSchema.optional(),
    percentBps: z.coerce.number().int().min(0).max(1_000_000).optional(),
    fixedAmount: z.coerce.number().min(0).optional(),
    minCommission: z.coerce.number().min(0).optional(),
    maxCommission: z.coerce.number().min(0).optional(),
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

export const listComissionPoliciesQuerySchema = z.object({
  tenantId: z.string().uuid().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  method: payMethodSchema.optional(),
  appliesTo: movementTypeSchema.optional(),
  base: commissionBaseSchema.optional(),
  currency: z.string().trim().toUpperCase().length(3).optional(),
  planId: z.string().uuid().optional(),
  accountId: z.string().uuid().optional(),
  active: z.coerce.boolean().optional(),
})

export const byIdParamsSchema = z.object({
  id: z.string().uuid(),
})

export const setDefaultComissionPlanSchema = z.object({
  tenantId: z.string().uuid().optional(),
  comissionPlanId: z.string().uuid(),
})

export const resolveEffectiveComissionPolicyQuerySchema = z.object({
  tenantId: z.string().uuid().optional(),
  accountId: z.string().uuid(),
  method: payMethodSchema,
  appliesTo: movementTypeSchema,
  currency: z.string().trim().toUpperCase().length(3),
  at: z.coerce.date().optional(),
})

export const rejectComissionPolicySchema = z.object({
  reason: z.string().trim().min(3).max(255),
})

export type RejectComissionPolicyInput = z.infer<
  typeof rejectComissionPolicySchema
>

export type CreateComissionPlanInput = z.infer<typeof createComissionPlanSchema>
export type UpdateComissionPlanInput = z.infer<typeof updateComissionPlanSchema>
export type CreateComissionPolicyInput = z.infer<
  typeof createComissionPolicySchema
>
export type UpdateComissionPolicyInput = z.infer<
  typeof updateComissionPolicySchema
>
export type ListComissionPoliciesQuery = z.infer<
  typeof listComissionPoliciesQuerySchema
>
export type SetDefaultComissionPlanInput = z.infer<
  typeof setDefaultComissionPlanSchema
>
export type ResolveEffectiveComissionPolicyQuery = z.infer<
  typeof resolveEffectiveComissionPolicyQuerySchema
>
