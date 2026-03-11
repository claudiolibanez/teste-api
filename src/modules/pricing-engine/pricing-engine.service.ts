import { Injectable } from '@nestjs/common'

import { Prisma } from '@/generated/prisma/client'
import type { CommissionBase } from '@/generated/prisma/enums'
import { BaseComissionsService } from '@/modules/base-comissions/base-comissions.service'
import { BaseFeesService } from '@/modules/base-fees/base-fees.service'
import type {
  CalculateTransactionInput,
  CalculateTransactionResult,
} from '@/modules/pricing-engine/pricing-engine.types'

const MONEY_SCALE = 2
const BPS_DIVISOR = 10_000
const NO_MAX_CAP = new Prisma.Decimal(0)

@Injectable()
export class PricingEngineService {
  constructor(
    private readonly baseFeesService: BaseFeesService,
    private readonly baseComissionsService: BaseComissionsService,
  ) {}

  async calculate(
    input: CalculateTransactionInput,
  ): Promise<CalculateTransactionResult> {
    const occurredAt = input.occurredAt ?? new Date()
    const currency = input.currency.toUpperCase()
    const grossAmount = this.roundMoney(input.amount)

    const feeLayers = await this.baseFeesService.resolvePolicyLayersByTenant({
      tenantId: input.tenantId,
      accountId: input.accountId,
      method: input.method,
      appliesTo: input.movementType,
      currency,
      occurredAt,
    })

    const feeLayerValues = [
      feeLayers.basePolicy,
      feeLayers.additionalPolicy,
      feeLayers.accountPolicy,
    ]
      .filter((item) => Boolean(item))
      .map((policy) =>
        this.calculatePolicyAmount({
          baseAmount: grossAmount,
          percentBps: policy!.percentBps,
          fixedAmount: policy!.fixedAmount,
          minAmount: policy!.minFee,
          maxAmount: policy!.maxFee,
        }),
      )

    const rawFeeAmount = feeLayerValues.reduce(
      (sum, value) => this.roundMoney(sum.add(value)),
      new Prisma.Decimal(0),
    )
    const feeAmount = Prisma.Decimal.min(rawFeeAmount, grossAmount)

    const netBeforeCommission = this.roundMoney(grossAmount.sub(feeAmount))

    const commissionLayers = input.partnerAccountId
      ? await this.baseComissionsService.resolvePolicyLayersByTenant({
          tenantId: input.tenantId,
          accountId: input.partnerAccountId,
          method: input.method,
          appliesTo: input.movementType,
          currency,
          occurredAt,
        })
      : null

    const commissionLayerValues = commissionLayers
      ? [
          commissionLayers.basePolicy,
          commissionLayers.additionalPolicy,
          commissionLayers.accountPolicy,
        ]
          .filter((item) => Boolean(item))
          .map((policy) => {
            const baseAmount = this.getCommissionBaseAmount(
              policy!.base,
              grossAmount,
              feeAmount,
              netBeforeCommission,
            )

            return this.calculatePolicyAmount({
              baseAmount,
              percentBps: policy!.percentBps,
              fixedAmount: policy!.fixedAmount,
              minAmount: policy!.minCommission,
              maxAmount: policy!.maxCommission,
            })
          })
      : []

    const rawCommissionAmount = commissionLayerValues.reduce(
      (sum, value) => this.roundMoney(sum.add(value)),
      new Prisma.Decimal(0),
    )
    const commissionAmount = Prisma.Decimal.min(
      rawCommissionAmount,
      netBeforeCommission,
    )

    const netAmount = this.roundMoney(netBeforeCommission.sub(commissionAmount))

    const feePolicies = [
      feeLayers.basePolicy,
      feeLayers.additionalPolicy,
      feeLayers.accountPolicy,
    ]
      .filter((item) => Boolean(item))
      .map((policy) => ({ id: policy!.id, source: policy!.source }))

    const commissionPolicies = commissionLayers
      ? [
          commissionLayers.basePolicy,
          commissionLayers.additionalPolicy,
          commissionLayers.accountPolicy,
        ]
          .filter((item) => Boolean(item))
          .map((policy) => ({
            id: policy!.id,
            source: policy!.source,
            base: policy!.base,
          }))
      : []

    return {
      grossAmount: grossAmount.toString(),
      feeAmount: feeAmount.toString(),
      commissionAmount: commissionAmount.toString(),
      netAmount: netAmount.toString(),
      platformFeeAmount: feeAmount.toString(),
      managerFeeAmount: '0.00',
      platformOnManagerFeeAmount: '0.00',
      partnerCommissionAmount: commissionAmount.toString(),
      partnerCommissionCurrency:
        commissionPolicies.length > 0 ? currency : null,
      feeBreakdown: {
        currency,
        feePolicies,
        commissionPolicies,
      },
    }
  }

  private calculatePolicyAmount(input: {
    baseAmount: Prisma.Decimal
    percentBps: number
    fixedAmount: Prisma.Decimal
    minAmount: Prisma.Decimal
    maxAmount: Prisma.Decimal
  }) {
    const percentAmount = this.roundMoney(
      input.baseAmount.mul(input.percentBps).div(BPS_DIVISOR),
    )
    const rawAmount = this.roundMoney(percentAmount.add(input.fixedAmount))
    const minApplied = Prisma.Decimal.max(rawAmount, input.minAmount)
    const withCap = input.maxAmount.gt(NO_MAX_CAP)
      ? Prisma.Decimal.min(minApplied, input.maxAmount)
      : minApplied

    return this.roundMoney(withCap)
  }

  private getCommissionBaseAmount(
    base: CommissionBase,
    grossAmount: Prisma.Decimal,
    feeAmount: Prisma.Decimal,
    netBeforeCommission: Prisma.Decimal,
  ) {
    if (base === 'FEE') {
      return feeAmount
    }

    if (base === 'NET') {
      return netBeforeCommission
    }

    return grossAmount
  }

  private roundMoney(amount: Prisma.Decimal | string | number) {
    return new Prisma.Decimal(amount).toDecimalPlaces(
      MONEY_SCALE,
      Prisma.Decimal.ROUND_HALF_UP,
    )
  }
}
