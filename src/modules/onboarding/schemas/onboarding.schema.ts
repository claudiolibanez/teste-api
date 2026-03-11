import { z } from 'zod'

export const onboardingPersonTypeSchema = z.enum(['PERSON', 'COMPANY'])

export const onboardingAddressSchema = z.object({
  postalCode: z.string().min(8).max(9),
  street: z.string().min(1).max(120),
  number: z.string().min(1).max(20),
  addressComplement: z.string().min(1).max(120).optional(),
  neighborhood: z.string().min(1).max(120),
  city: z.string().min(1).max(120),
  state: z.string().length(2),
})

export const onboardingPartnerSchema = z.object({
  documentNumber: z.string().min(11).max(20),
  fullName: z.string().min(1).max(120),
  socialName: z.string().min(1).max(120).optional(),
  motherName: z.string().min(1).max(120),
  birthDate: z.coerce.date(),
  phoneNumber: z.string().min(1).max(20),
  email: z.string().email(),
  isPoliticallyExposedPerson: z.boolean().optional(),
})

export const createOnboardingSchema = z
  .object({
    personType: onboardingPersonTypeSchema,
    name: z.string().min(1).max(120),
    document: z.string().min(11).max(20),
    email: z.string().email(),
    password: z.string().min(8),
    phoneNumber: z.string().min(1).max(20).optional(),
    accountName: z.string().min(1).max(120).optional(),
    legalName: z.string().min(1).max(120).optional(),
    tradingName: z.string().min(1).max(120).optional(),
    socialName: z.string().min(1).max(120).optional(),
    motherName: z.string().min(1).max(120).optional(),
    birthDate: z.coerce.date().optional(),
    isPoliticallyExposedPerson: z.boolean().optional(),
    managerCode: z.string().min(6).max(64).optional(),
    address: onboardingAddressSchema,
    partners: z.array(onboardingPartnerSchema).optional(),
  })
  .refine(
    (payload) =>
      payload.personType !== 'COMPANY' ||
      (payload.partners && payload.partners.length > 0),
    {
      message: 'Para PJ, informe ao menos um partner.',
      path: ['partners'],
    },
  )

export type CreateOnboardingInput = z.infer<typeof createOnboardingSchema>
