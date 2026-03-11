import { z } from 'zod'

export const accountPersonTypeSchema = z.enum(['PERSON', 'COMPANY'])
export const accountStatusSchema = z.enum([
  'ACTIVE',
  'INACTIVE',
  'BLOCKED',
  'SUSPENDED',
  'CLOSED',
])
export const accountKindSchema = z.enum(['STANDARD', 'PARTNER'])

export const createAccountSchema = z.object({
  name: z.string().min(1).max(120),
  document: z.string().min(11).max(20),
  personType: accountPersonTypeSchema,
  accountNumber: z.string().min(1).max(20),
  accountNumberDv: z.string().min(1).max(2).optional(),
  legalName: z.string().min(1).max(120).optional(),
  tradingName: z.string().min(1).max(120).optional(),
  phoneNumber: z.string().min(1).max(20).optional(),
  contactEmail: z.string().email().optional(),
  socialName: z.string().min(1).max(120).optional(),
  motherName: z.string().min(1).max(120).optional(),
  birthDate: z.coerce.date().optional(),
  isPoliticallyExposedPerson: z.boolean().optional(),
})

export const updateAccountSchema = z
  .object({
    name: z.string().min(1).max(120).optional(),
    document: z.string().min(11).max(20).optional(),
    personType: accountPersonTypeSchema.optional(),
    accountNumber: z.string().min(1).max(20).optional(),
    accountNumberDv: z.string().min(1).max(2).nullable().optional(),
    legalName: z.string().min(1).max(120).nullable().optional(),
    tradingName: z.string().min(1).max(120).nullable().optional(),
    phoneNumber: z.string().min(1).max(20).nullable().optional(),
    contactEmail: z.string().email().nullable().optional(),
    socialName: z.string().min(1).max(120).nullable().optional(),
    motherName: z.string().min(1).max(120).nullable().optional(),
    birthDate: z.coerce.date().nullable().optional(),
    isPoliticallyExposedPerson: z.boolean().optional(),
    kind: accountKindSchema.optional(),
  })
  .refine((payload) => Object.keys(payload).length > 0, {
    message: 'Pelo menos um campo deve ser informado para atualização.',
  })

export const rejectAccountSchema = z.object({
  reason: z.string().trim().min(3).max(255),
})

export const accountResponseSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(120),
  document: z.string().min(11).max(20),
  personType: accountPersonTypeSchema,
  status: z.string().min(1),
  onboardingStatus: z.enum(['PENDING_APPROVAL', 'APPROVED', 'REJECTED']),
  kind: z.string().min(1),
  accountNumber: z.string().min(1).max(20),
  contactEmail: z.string().email().nullable(),
  phoneNumber: z.string().min(1).max(20).nullable(),
  tenantId: z.string().uuid(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
})

export const accountsResponseSchema = z.array(accountResponseSchema)

export const accountDetailsResponseSchema = accountResponseSchema.extend({
  legalName: z.string().min(1).max(120).nullable(),
  tradingName: z.string().min(1).max(120).nullable(),
  socialName: z.string().min(1).max(120).nullable(),
  motherName: z.string().min(1).max(120).nullable(),
  birthDate: z.coerce.date().nullable(),
  accountNumberDv: z.string().min(1).max(2).nullable(),
  isPoliticallyExposedPerson: z.boolean(),
})

export const accountsPaginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  name: z.string().min(1).max(120).optional(),
  document: z.string().min(11).max(20).optional(),
  personType: accountPersonTypeSchema.optional(),
  status: accountStatusSchema.optional(),
  kind: accountKindSchema.optional(),
  accountNumber: z.string().min(1).max(20).optional(),
  contactEmail: z.string().email().optional(),
  phoneNumber: z.string().min(1).max(20).optional(),
})

export const accountByIdParamsSchema = z.object({
  id: z.string().uuid(),
})

export type CreateAccountInput = z.infer<typeof createAccountSchema>
export type UpdateAccountInput = z.infer<typeof updateAccountSchema>
export type AccountResponse = z.infer<typeof accountResponseSchema>
export type AccountDetailsResponse = z.infer<
  typeof accountDetailsResponseSchema
>
export type AccountsPaginationQuery = z.infer<
  typeof accountsPaginationQuerySchema
>
export type AccountByIdParams = z.infer<typeof accountByIdParamsSchema>
export type RejectAccountInput = z.infer<typeof rejectAccountSchema>
