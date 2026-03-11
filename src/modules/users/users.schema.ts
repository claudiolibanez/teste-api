import { z } from 'zod'

export const userRoleSchema = z.enum(['ADMIN', 'MANAGER', 'CLIENT'])
export const userStatusSchema = z.enum(['ACTIVE', 'INACTIVE'])

export const createUserSchema = z.object({
  name: z.string().min(1).max(120),
  email: z.string().email(),
  passwordHash: z.string().min(1),
  role: userRoleSchema.optional(),
  status: userStatusSchema.optional(),
  isVerified: z.boolean().optional(),
  accountId: z.string().uuid().optional(),
})

export type CreateUserInput = z.infer<typeof createUserSchema>
