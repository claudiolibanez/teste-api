import { Injectable } from '@nestjs/common'

import { AppHttpException } from '@/common/errors/app-http.exception'
import { Prisma } from '@/generated/prisma/client'
import type { MovementType, PayMethod } from '@/generated/prisma/enums'
import { PrismaService } from '@/modules/prisma/prisma.service'

export type FeePolicySource =
  | 'BASE_PLATFORM'
  | 'ADDITIONAL_TENANT'
  | 'ACCOUNT_OVERRIDE'

export type FeePolicyResolved = {
  id: string
  source: FeePolicySource
  method: PayMethod
  appliesTo: MovementType
  percentBps: number
  fixedAmount: Prisma.Decimal
  minFee: Prisma.Decimal
  maxFee: Prisma.Decimal
  currency: string
  validFrom: Date
  validTo: Date | null
  active: boolean
}

export type FeePolicyLayers = {
  basePolicy: FeePolicyResolved | null
  additionalPolicy: FeePolicyResolved | null
  accountPolicy: FeePolicyResolved | null
}

@Injectable()
export class BaseFeesService {
  constructor(private readonly prismaService: PrismaService) {}

  async resolvePolicyLayersByTenant(input: {
    tenantId: string
    accountId: string
    method: PayMethod
    appliesTo: MovementType
    currency: string
    occurredAt: Date
  }): Promise<FeePolicyLayers> {
    const account = await this.prismaService.account.findFirst({
      where: {
        id: input.accountId,
        tenantId: input.tenantId,
        deletedAt: null,
      },
      select: {
        feePlanId: true,
      },
    })

    if (!account) {
      throw new AppHttpException(404, {
        code: 'ACCOUNT_NOT_FOUND',
        message: 'Conta não encontrada para resolver política de taxa.',
        details: { accountId: input.accountId },
      })
    }

    const settings = await this.prismaService.globalSettings.findUnique({
      where: { tenantId: input.tenantId },
      select: { defaultFeePlanId: true },
    })

    const basePolicyRow = settings?.defaultFeePlanId
      ? await this.prismaService.feePolicy.findFirst({
          where: {
            tenantId: input.tenantId,
            planId: settings.defaultFeePlanId,
            method: input.method,
            appliesTo: input.appliesTo,
            currency: input.currency,
            active: true,
            approvalStatus: 'APPROVED',
            validFrom: { lte: input.occurredAt },
            OR: [{ validTo: null }, { validTo: { gte: input.occurredAt } }],
          },
          orderBy: [{ validFrom: 'desc' }, { createdAt: 'desc' }],
          select: {
            id: true,
            method: true,
            appliesTo: true,
            percentBps: true,
            fixedAmount: true,
            minFee: true,
            maxFee: true,
            currency: true,
            validFrom: true,
            validTo: true,
            active: true,
          },
        })
      : null

    const additionalPolicyRow =
      account.feePlanId && account.feePlanId !== settings?.defaultFeePlanId
        ? await this.prismaService.feePolicy.findFirst({
            where: {
              tenantId: input.tenantId,
              planId: account.feePlanId,
              method: input.method,
              appliesTo: input.appliesTo,
              currency: input.currency,
              active: true,
              approvalStatus: 'APPROVED',
              validFrom: { lte: input.occurredAt },
              OR: [{ validTo: null }, { validTo: { gte: input.occurredAt } }],
            },
            orderBy: [{ validFrom: 'desc' }, { createdAt: 'desc' }],
            select: {
              id: true,
              method: true,
              appliesTo: true,
              percentBps: true,
              fixedAmount: true,
              minFee: true,
              maxFee: true,
              currency: true,
              validFrom: true,
              validTo: true,
              active: true,
            },
          })
        : null

    const accountPolicyRow = await this.prismaService.feePolicy.findFirst({
      where: {
        tenantId: input.tenantId,
        accountId: input.accountId,
        method: input.method,
        appliesTo: input.appliesTo,
        currency: input.currency,
        active: true,
        approvalStatus: 'APPROVED',
        validFrom: { lte: input.occurredAt },
        OR: [{ validTo: null }, { validTo: { gte: input.occurredAt } }],
      },
      orderBy: [{ validFrom: 'desc' }, { createdAt: 'desc' }],
      select: {
        id: true,
        method: true,
        appliesTo: true,
        percentBps: true,
        fixedAmount: true,
        minFee: true,
        maxFee: true,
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
