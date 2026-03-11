import { z } from 'zod'

import { accountPersonTypeSchema } from '@/modules/accounts/schemas/accounts.schema'
import {
  userRoleSchema,
  userStatusSchema,
} from '@/modules/users/schemas/users.schema'

export const signInSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
})

export const signUpSchema = z.object({
  name: z.string().min(1).max(120),
  email: z.string().email(),
  password: z.string().min(8),
  document: z.string().min(11).max(20),
  personType: accountPersonTypeSchema,
  accountName: z.string().min(1).max(120).optional(),
  phoneNumber: z.string().min(1).max(20).optional(),
})

export const forgotPasswordSchema = z.object({
  email: z.string().email(),
})

export const resetPasswordSchema = z.object({
  token: z.string().min(16),
  newPassword: z.string().min(8),
})

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(8),
  newPassword: z.string().min(8),
})

export const verifyEmailSchema = z.object({
  token: z.string().min(16),
})

export const confirmEmailQuerySchema = z.object({
  token: z.string().min(16),
})

export const resendVerifyEmailSchema = z.object({
  email: z.string().email().optional(),
})

export const authUserSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(120),
  email: z.string().email(),
  role: userRoleSchema,
  status: userStatusSchema,
  isVerified: z.boolean(),
  accountId: z.string().uuid().nullable(),
  tenantId: z.string().uuid().nullable(),
  scope: z.enum(['platform', 'tenant']),
  roles: z.array(z.string()),
  permissions: z.array(z.string()),
})

export const signInResponseSchema = z.object({
  accessToken: z.string().min(10),
  tokenType: z.literal('Bearer'),
  expiresIn: z.string(),
})

export const authMessageSchema = z.object({
  message: z.string().min(1),
})

export const signUpResponseSchema = z.object({
  message: z.string().min(1),
  user: authUserSchema,
})

export type SignInInput = z.infer<typeof signInSchema>
export type SignUpInput = z.infer<typeof signUpSchema>
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>
export type VerifyEmailInput = z.infer<typeof verifyEmailSchema>
export type ConfirmEmailQuery = z.infer<typeof confirmEmailQuerySchema>
export type ResendVerifyEmailInput = z.infer<typeof resendVerifyEmailSchema>
export type AuthUser = z.infer<typeof authUserSchema>
export type SignInResponse = z.infer<typeof signInResponseSchema>
