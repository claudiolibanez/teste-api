import { Injectable } from '@nestjs/common'

import { AppHttpException } from '@/common/errors/app-http.exception'
import type { MovementType, PayMethod } from '@/generated/prisma/enums'
import type { UserPayload } from '@/modules/auth/strategies/jwt.strategy'
import { PricingEngineService } from '@/modules/pricing-engine/pricing-engine.service'
import { PrismaService } from '@/modules/prisma/prisma.service'
import type { SimulatorInput } from '@/modules/simulator/schemas/simulator.schema'

@Injectable()
export class SimulatorService {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly pricingEngineService: PricingEngineService,
  ) {}

  async fees(input: SimulatorInput, actor: UserPayload) {
    const { tenantId, accountId } = await this.resolveUserAccount(actor)
    const result = await this.pricingEngineService.calculate({
      tenantId,
      accountId,
      amount: input.amount,
      currency: input.currency,
      method: this.mapMethod(input.method),
      movementType: this.mapMovementType(input.method),
    })

    return {
      method: input.method,
      amount: input.amount,
      currency: input.currency,
      grossAmount: this.toAmount(result.grossAmount),
      feeAmount: this.toAmount(result.feeAmount),
      platformFeeAmount: this.toAmount(result.platformFeeAmount),
      managerFeeAmount: this.toAmount(result.managerFeeAmount),
      platformOnManagerFeeAmount: this.toAmount(
        result.platformOnManagerFeeAmount,
      ),
      netAmount: this.toAmount(result.netAmount),
    }
  }

  async commissions(input: SimulatorInput, actor: UserPayload) {
    const { tenantId, accountId } = await this.resolveUserAccount(actor)
    const result = await this.pricingEngineService.calculate({
      tenantId,
      accountId,
      amount: input.amount,
      currency: input.currency,
      method: this.mapMethod(input.method),
      movementType: this.mapMovementType(input.method),
      partnerAccountId: accountId,
    })

    return {
      method: input.method,
      amount: input.amount,
      currency: input.currency,
      grossAmount: this.toAmount(result.grossAmount),
      commissionAmount: this.toAmount(result.commissionAmount),
      partnerCommissionAmount: this.toAmount(result.partnerCommissionAmount),
      partnerCommissionCurrency: result.partnerCommissionCurrency,
      netAmount: this.toAmount(result.netAmount),
    }
  }

  async quote(input: SimulatorInput, actor: UserPayload) {
    const { tenantId, accountId } = await this.resolveUserAccount(actor)
    const result = await this.pricingEngineService.calculate({
      tenantId,
      accountId,
      amount: input.amount,
      currency: input.currency,
      method: this.mapMethod(input.method),
      movementType: this.mapMovementType(input.method),
      partnerAccountId: accountId,
    })

    return {
      method: input.method,
      amount: input.amount,
      currency: input.currency,
      grossAmount: this.toAmount(result.grossAmount),
      feeAmount: this.toAmount(result.feeAmount),
      commissionAmount: this.toAmount(result.commissionAmount),
      netAmount: this.toAmount(result.netAmount),
      platformFeeAmount: this.toAmount(result.platformFeeAmount),
      managerFeeAmount: this.toAmount(result.managerFeeAmount),
      platformOnManagerFeeAmount: this.toAmount(
        result.platformOnManagerFeeAmount,
      ),
      partnerCommissionAmount: this.toAmount(result.partnerCommissionAmount),
      partnerCommissionCurrency: result.partnerCommissionCurrency,
      feeBreakdown: result.feeBreakdown,
    }
  }

  private async resolveUserAccount(actor: UserPayload) {
    if (actor.scope !== 'tenant' || !actor.tenantId) {
      throw new AppHttpException(403, {
        code: 'TENANT_CONTEXT_REQUIRED',
        message: 'Esta operação exige contexto de tenant.',
      })
    }

    const user = await this.prismaService.user.findFirst({
      where: {
        id: actor.sub,
        tenantId: actor.tenantId,
        deletedAt: null,
      },
      select: {
        id: true,
        accountId: true,
      },
    })

    if (!user?.accountId) {
      throw new AppHttpException(404, {
        code: 'USER_ACCOUNT_NOT_FOUND',
        message: 'Conta do usuário não encontrada.',
        details: { userId: actor.sub },
      })
    }

    return { tenantId: actor.tenantId, accountId: user.accountId }
  }

  private mapMethod(method: SimulatorInput['method']): PayMethod {
    if (method === 'PIX') return 'PIX'
    if (method === 'BOLETO') return 'BANK_SLIP'
    if (method === 'TEV') return 'INTRALEDGER'
    return 'TED'
  }

  private mapMovementType(method: SimulatorInput['method']): MovementType {
    if (method === 'TED' || method === 'TEV') return 'OUT'
    return 'IN'
  }

  private toAmount(value: string | number) {
    return Math.round((Number(value) + Number.EPSILON) * 100) / 100
  }
}
