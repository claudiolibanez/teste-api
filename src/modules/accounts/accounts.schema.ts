import { z } from 'zod'

export const accountPersonTypeSchema = z.enum(['PERSON', 'COMPANY'])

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

export type CreateAccountInput = z.infer<typeof createAccountSchema>
