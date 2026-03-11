import { z } from 'zod'

export const tenantStatusSchema = z.enum(['ACTIVE', 'INACTIVE', 'SUSPENDED'])

export const createTenantSchema = z.object({
  name: z.string().min(1).max(120),
  slug: z
    .string()
    .min(2)
    .max(63)
    .regex(
      /^[a-z0-9-]+$/,
      'Slug deve conter apenas letras minúsculas, números e hífen.',
    )
    .transform((value) => value.toLowerCase()),
  status: tenantStatusSchema.optional(),
})

export const updateTenantSchema = z
  .object({
    name: z.string().min(1).max(120).optional(),
    slug: z
      .string()
      .min(2)
      .max(63)
      .regex(
        /^[a-z0-9-]+$/,
        'Slug deve conter apenas letras minúsculas, números e hífen.',
      )
      .transform((value) => value.toLowerCase())
      .optional(),
    status: tenantStatusSchema.optional(),
  })
  .refine((payload) => Object.keys(payload).length > 0, {
    message: 'Pelo menos um campo deve ser informado para atualização.',
  })

export const tenantsPaginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  name: z.string().min(1).max(120).optional(),
  slug: z
    .string()
    .min(2)
    .max(63)
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  status: tenantStatusSchema.optional(),
})

export const tenantByIdParamsSchema = z.object({
  id: z.string().uuid(),
})

export const tenantResponseSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(120),
  slug: z.string().min(2).max(63),
  status: tenantStatusSchema,
  primaryDomainId: z.string().uuid().nullable(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
  deletedAt: z.coerce.date().nullable(),
})

export const tenantsResponseSchema = z.array(tenantResponseSchema)

export type CreateTenantInput = z.infer<typeof createTenantSchema>
export type UpdateTenantInput = z.infer<typeof updateTenantSchema>
export type TenantsPaginationQuery = z.infer<
  typeof tenantsPaginationQuerySchema
>
export type TenantByIdParams = z.infer<typeof tenantByIdParamsSchema>
export type TenantResponse = z.infer<typeof tenantResponseSchema>
