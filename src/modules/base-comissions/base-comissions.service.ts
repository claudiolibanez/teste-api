import { Injectable } from '@nestjs/common'

import { AppHttpException } from '@/common/errors/app-http.exception'
import { Prisma } from '@/generated/prisma/client'
import type {
  CommissionBase,
  MovementType,
  PayMethod,
} from '@/generated/prisma/enums'
import { PrismaService } from '@/modules/prisma/prisma.service'

export type ComissionPolicySource =
  | 'BASE_PLATFORM'
  | 'ADDITIONAL_TENANT'
  | 'ACCOUNT_OVERRIDE'

export type ComissionPolicyResolved = {
  id: string
  source: ComissionPolicySource
  method: PayMethod
  appliesTo: MovementType
  base: CommissionBase
  percentBps: number
  fixedAmount: Prisma.Decimal
  minCommission: Prisma.Decimal
  maxCommission: Prisma.Decimal
  currency: string
  validFrom: Date
  validTo: Date | null
  active: boolean
}

export type ComissionPolicyLayers = {
  basePolicy: ComissionPolicyResolved | null
  additionalPolicy: ComissionPolicyResolved | null
  accountPolicy: ComissionPolicyResolved | null
}

@Injectable()
export class BaseComissionsService {
  constructor(private readonly prismaService: PrismaService) {}

  async resolvePolicyLayersByTenant(input: {
    tenantId: string
    accountId: string
    method: PayMethod
    appliesTo: MovementType
    currency: string
    occurredAt: Date
  }): Promise<ComissionPolicyLayers> {
    const account = await this.prismaService.account.findFirst({
      where: {
        id: input.accountId,
        tenantId: input.tenantId,
        deletedAt: null,
      },
      select: {
        commissionPlanId: true,
      },
    })

    if (!account) {
      throw new AppHttpException(404, {
        code: 'ACCOUNT_NOT_FOUND',
        message: 'Conta não encontrada para resolver política de comissão.',
        details: { accountId: input.accountId },
      })
    }

    const settings = await this.prismaService.globalSettings.findUnique({
      where: { tenantId: input.tenantId },
      select: { defaultCommissionPlanId: true },
    })

    const basePolicyRow = settings?.defaultCommissionPlanId
      ? await this.prismaService.commissionPolicy.findFirst({
          where: {
            tenantId: input.tenantId,
            planId: settings.defaultCommissionPlanId,
            method: input.method,
            appliesTo: input.appliesTo,
            currency: input.currency,
            active: true,
            validFrom: { lte: input.occurredAt },
            OR: [{ validTo: null }, { validTo: { gte: input.occurredAt } }],
          },
          orderBy: [{ validFrom: 'desc' }, { createdAt: 'desc' }],
          select: {
            id: true,
            method: true,
            appliesTo: true,
            base: true,
            percentBps: true,
            fixedAmount: true,
            minCommission: true,
            maxCommission: true,
            currency: true,
            validFrom: true,
            validTo: true,
            active: true,
          },
        })
      : null

    const additionalPolicyRow =
      account.commissionPlanId &&
      account.commissionPlanId !== settings?.defaultCommissionPlanId
        ? await this.prismaService.commissionPolicy.findFirst({
            where: {
              tenantId: input.tenantId,
              planId: account.commissionPlanId,
              method: input.method,
              appliesTo: input.appliesTo,
              currency: input.currency,
              active: true,
              validFrom: { lte: input.occurredAt },
              OR: [{ validTo: null }, { validTo: { gte: input.occurredAt } }],
            },
            orderBy: [{ validFrom: 'desc' }, { createdAt: 'desc' }],
            select: {
              id: true,
              method: true,
              appliesTo: true,
              base: true,
              percentBps: true,
              fixedAmount: true,
              minCommission: true,
              maxCommission: true,
              currency: true,
              validFrom: true,
              validTo: true,
              active: true,
            },
          })
        : null

    const accountPolicyRow =
      await this.prismaService.commissionPolicy.findFirst({
        where: {
          tenantId: input.tenantId,
          accountId: input.accountId,
          method: input.method,
          appliesTo: input.appliesTo,
          currency: input.currency,
          active: true,
          validFrom: { lte: input.occurredAt },
          OR: [{ validTo: null }, { validTo: { gte: input.occurredAt } }],
        },
        orderBy: [{ validFrom: 'desc' }, { createdAt: 'desc' }],
        select: {
          id: true,
          method: true,
          appliesTo: true,
          base: true,
          percentBps: true,
          fixedAmount: true,
          minCommission: true,
          maxCommission: true,
          currency: true,
          validFrom: true,
          validTo: true,
          active: true,
        },
      })

    return {
      basePolicy: basePolicyRow
        ? { ...basePolicyRow, source: 'BASE_PLATFORM' }
        : null,
      additionalPolicy: additionalPolicyRow
        ? { ...additionalPolicyRow, source: 'ADDITIONAL_TENANT' }
        : null,
      accountPolicy: accountPolicyRow
        ? { ...accountPolicyRow, source: 'ACCOUNT_OVERRIDE' }
        : null,
    }
  }

  async resolveEffectivePolicyByTenant(input: {
    tenantId: string
    accountId: string
    method: PayMethod
    appliesTo: MovementType
    currency: string
    occurredAt: Date
  }) {
    const layers = await this.resolvePolicyLayersByTenant(input)

    return layers.accountPolicy ?? layers.additionalPolicy ?? layers.basePolicy
  }
}
