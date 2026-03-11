import { z } from 'zod'

const legalTextSchema = z.string().trim().min(1)
const legalUrlSchema = z.string().trim().url()

export const updateTenantLegalSettingsSchema = z
  .object({
    tenantId: z.string().uuid().optional(),
    termsOfUse: legalTextSchema.nullable().optional(),
    termsOfUseUrl: legalUrlSchema.nullable().optional(),
    privacyPolicy: legalTextSchema.nullable().optional(),
    privacyPolicyUrl: legalUrlSchema.nullable().optional(),
  })
  .refine(
    (value) =>
      value.termsOfUse !== undefined ||
      value.termsOfUseUrl !== undefined ||
      value.privacyPolicy !== undefined ||
      value.privacyPolicyUrl !== undefined,
    {
      message: 'At least one legal settings field must be provided for update.',
      path: ['termsOfUse'],
    },
  )

export const tenantLegalSettingsResponseSchema = z.object({
  tenantId: z.string().uuid(),
  termsOfUse: z.string().nullable(),
  termsOfUseUrl: z.string().nullable(),
  privacyPolicy: z.string().nullable(),
  privacyPolicyUrl: z.string().nullable(),
  updatedAt: z.date(),
})

export type UpdateTenantLegalSettingsInput = z.infer<
  typeof updateTenantLegalSettingsSchema
>

export type TenantLegalSettingsResponse = z.infer<
  typeof tenantLegalSettingsResponseSchema
>
