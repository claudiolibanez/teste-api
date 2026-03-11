import { z } from 'zod'

export const walletAccountParamsSchema = z.object({
  accountId: z.string().uuid(),
})

export const walletAmountSchema = z.object({
  amount: z.number().positive(),
})

export const walletBalanceResponseSchema = z.object({
  accountId: z.string().uuid(),
  currency: z.string().length(3),
  kind: z.string().min(1),
  balance: z.number(),
  blockedBalance: z.number(),
  availableBalance: z.number(),
})

export type WalletAccountParams = z.infer<typeof walletAccountParamsSchema>
export type WalletAmountInput = z.infer<typeof walletAmountSchema>
export type WalletBalanceResponse = z.infer<typeof walletBalanceResponseSchema>
