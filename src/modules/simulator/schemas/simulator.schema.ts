import { z } from 'zod'

export const simulatorMethodSchema = z.enum(['PIX', 'BOLETO', 'TEV', 'TED'])

export const simulatorInputSchema = z.object({
  method: simulatorMethodSchema,
  amount: z.coerce.number().positive(),
  currency: z.string().trim().toUpperCase().length(3).default('BRL'),
})

export const simulatorFeesResponseSchema = z.object({
  method: simulatorMethodSchema,
  amount: z.number(),
  currency: z.string().length(3),
  grossAmount: z.number(),
  feeAmount: z.number(),
  platformFeeAmount: z.number(),
  managerFeeAmount: z.number(),
  platformOnManagerFeeAmount: z.number(),
  netAmount: z.number(),
})

export const simulatorCommissionsResponseSchema = z.object({
  method: simulatorMethodSchema,
  amount: z.number(),
  currency: z.string().length(3),
  grossAmount: z.number(),
  commissionAmount: z.number(),
  partnerCommissionAmount: z.number(),
  partnerCommissionCurrency: z.string().length(3).nullable(),
  netAmount: z.number(),
})

export const simulatorQuoteResponseSchema = z.object({
  method: simulatorMethodSchema,
  amount: z.number(),
  currency: z.string().length(3),
  grossAmount: z.number(),
  feeAmount: z.number(),
  commissionAmount: z.number(),
  netAmount: z.number(),
  platformFeeAmount: z.number(),
  managerFeeAmount: z.number(),
  platformOnManagerFeeAmount: z.number(),
  partnerCommissionAmount: z.number(),
  partnerCommissionCurrency: z.string().length(3).nullable(),
  feeBreakdown: z.object({
    currency: z.string().length(3),
    feePolicies: z.array(
      z.object({
        id: z.string().uuid(),
        source: z.enum([
          'BASE_PLATFORM',
          'ADDITIONAL_TENANT',
          'ACCOUNT_OVERRIDE',
        ]),
      }),
    ),
    commissionPolicies: z.array(
      z.object({
        id: z.string().uuid(),
        source: z.enum([
          'BASE_PLATFORM',
          'ADDITIONAL_TENANT',
          'ACCOUNT_OVERRIDE',
        ]),
        base: z.enum(['FEE', 'GROSS', 'NET']),
      }),
    ),
  }),
})

export type SimulatorInput = z.infer<typeof simulatorInputSchema>
