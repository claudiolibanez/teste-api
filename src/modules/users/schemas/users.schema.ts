import { z } from 'zod'

export const userRoleSchema = z.enum(['ADMIN', 'MANAGER', 'CLIENT'])
export const userStatusSchema = z.enum(['ACTIVE', 'INACTIVE'])

export const createUserSchema = z.object({
  name: z.string().min(1).max(120),
  email: z.string().email(),
  password: z.string().min(8),
  role: userRoleSchema.optional(),
  status: userStatusSchema.optional(),
  isVerified: z.boolean().optional(),
  accountId: z.string().uuid().optional(),
})

export const updateUserSchema = z
  .object({
    name: z.string().min(1).max(120).optional(),
    email: z.string().email().optional(),
    password: z.string().min(8).optional(),
    role: userRoleSchema.optional(),
    status: userStatusSchema.optional(),
    isVerified: z.boolean().optional(),
    accountId: z.string().uuid().nullable().optional(),
  })
  .refine((payload) => Object.keys(payload).length > 0, {
    message: 'Pelo menos um campo deve ser informado para atualização.',
  })

export const userResponseSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(120),
  email: z.string().email(),
  role: userRoleSchema,
  status: userStatusSchema,
  isVerified: z.boolean(),
  accountId: z.string().uuid().nullable(),
  tenantId: z.string().uuid().nullable(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
})

export const usersResponseSchema = z.array(userResponseSchema)

export const usersPaginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  name: z.string().min(1).max(120).optional(),
  email: z.string().email().optional(),
  role: userRoleSchema.optional(),
  status: userStatusSchema.optional(),
  isVerified: z.coerce.boolean().optional(),
  accountId: z.string().uuid().optional(),
})

export const userByIdParamsSchema = z.object({
  id: z.string().uuid(),
})

export type CreateUserInput = z.infer<typeof createUserSchema>
export type UpdateUserInput = z.infer<typeof updateUserSchema>
export type UserResponse = z.infer<typeof userResponseSchema>
export type UsersPaginationQuery = z.infer<typeof usersPaginationQuerySchema>
export type UserByIdParams = z.infer<typeof userByIdParamsSchema>
