import { z } from 'zod'

export const managerStatusSchema = z.enum(['ACTIVE', 'INACTIVE'])

export const createManagerSchema = z.object({
  name: z.string().min(1).max(120),
  email: z.string().email(),
  password: z.string().min(8),
  status: managerStatusSchema.optional(),
  isVerified: z.boolean().optional(),
  tenantId: z.string().uuid().optional(),
})

export const updateManagerSchema = z
  .object({
    name: z.string().min(1).max(120).optional(),
    email: z.string().email().optional(),
    password: z.string().min(8).optional(),
    status: managerStatusSchema.optional(),
    isVerified: z.boolean().optional(),
  })
  .refine((payload) => Object.keys(payload).length > 0, {
    message: 'Pelo menos um campo deve ser informado para atualização.',
  })

export const listManagersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  tenantId: z.string().uuid().optional(),
  name: z.string().min(1).max(120).optional(),
  email: z.string().email().optional(),
  status: managerStatusSchema.optional(),
  isVerified: z.coerce.boolean().optional(),
})

export const managerIdParamsSchema = z.object({
  id: z.string().uuid(),
})

export const managerResponseSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(120),
  email: z.string().email(),
  role: z.literal('MANAGER'),
  status: managerStatusSchema,
  isVerified: z.boolean(),
  tenantId: z.string().uuid().nullable(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
})

export const managersResponseSchema = z.array(managerResponseSchema)

export type CreateManagerInput = z.infer<typeof createManagerSchema>
export type UpdateManagerInput = z.infer<typeof updateManagerSchema>
export type ListManagersQuery = z.infer<typeof listManagersQuerySchema>
export type ManagerIdParams = z.infer<typeof managerIdParamsSchema>
