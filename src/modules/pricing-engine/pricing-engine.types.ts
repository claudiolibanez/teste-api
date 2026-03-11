import type {
  CommissionBase,
  MovementType,
  PayMethod,
} from '@/generated/prisma/enums'

export type CalculateTransactionInput = {
  tenantId: string
  accountId: string
  amount: string | number
  currency: string
  method: PayMethod
  movementType: MovementType
  partnerAccountId?: string | null
  occurredAt?: Date
}

export type AppliedPolicy = {
  id: string
  source: 'BASE_PLATFORM' | 'ADDITIONAL_TENANT' | 'ACCOUNT_OVERRIDE'
}

export type CalculateTransactionResult = {
  grossAmount: string
  feeAmount: string
  commissionAmount: string
  netAmount: string
  platformFeeAmount: string
  managerFeeAmount: string
  platformOnManagerFeeAmount: string
  partnerCommissionAmount: string
  partnerCommissionCurrency: string | null
  feeBreakdown: {
    currency: string
    feePolicies: Array<AppliedPolicy>
    commissionPolicies: Array<AppliedPolicy & { base: CommissionBase }>
  }
}
