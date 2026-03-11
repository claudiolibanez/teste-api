import { Injectable } from '@nestjs/common'

import { AppHttpException } from '@/common/errors/app-http.exception'
import type {
  CreatePixChargeInput,
  PixChargeResponse,
} from '@/modules/charges/schemas/charges.schema'
import { PrismaService } from '@/modules/prisma/prisma.service'
import { TenancyService } from '@/modules/tenancy/tenancy.service'

@Injectable()
export class ChargesService {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly tenancyService: TenancyService,
  ) {}

  async createPix(input: CreatePixChargeInput): Promise<PixChargeResponse> {
    const tenantId = this.requireTenantId()
    await this.ensureAccountExists(input.accountId, tenantId)

    const pixKey = await this.prismaService.pixKey.findFirst({
      where: {
        accountId: input.accountId,
        tenantId,
        status: 'ACTIVE',
      },
      select: { id: true },
    })

    if (!pixKey) {
      throw new AppHttpException(409, {
        code: 'PIX_KEY_REQUIRED',
        message:
          'É necessário possuir uma chave Pix ativa para criar cobrança.',
        details: { accountId: input.accountId },
      })
    }

    try {
      const created = await this.prismaService.charge.create({
        data: {
          method: 'PIX',
          amount: input.amount,
          currency: input.currency,
          accountId: input.accountId,
          tenantId,
          idempotencyKey: input.idempotencyKey ?? null,
          merchantReference: input.merchantReference ?? null,
          expiresAt: input.expiresAt ?? null,
        },
        select: {
          id: true,
          method: true,
          amount: true,
          currency: true,
          status: true,
          idempotencyKey: true,
          merchantReference: true,
          expiresAt: true,
          pixEmv: true,
          accountId: true,
          tenantId: true,
          createdAt: true,
          paidAt: true,
          canceledAt: true,
        },
      })

      return this.toResponse(created)
    } catch (error) {
      if (this.isUniqueConstraintError(error)) {
        throw new AppHttpException(409, {
          code: 'CHARGE_IDEMPOTENCY_CONFLICT',
          message: 'Já existe cobrança com o idempotencyKey informado.',
          details: {
            accountId: input.accountId,
            idempotencyKey: input.idempotencyKey,
          },
        })
      }

      throw error
    }
  }

  async findPixById(id: string): Promise<PixChargeResponse> {
    const tenantId = this.requireTenantId()
    const charge = await this.prismaService.charge.findFirst({
      where: {
        id,
        tenantId,
        method: 'PIX',
      },
      select: {
        id: true,
        method: true,
        amount: true,
        currency: true,
        status: true,
        idempotencyKey: true,
        merchantReference: true,
        expiresAt: true,
        pixEmv: true,
        accountId: true,
        tenantId: true,
        createdAt: true,
        paidAt: true,
        canceledAt: true,
      },
    })

    if (!charge) {
      throw new AppHttpException(404, {
        code: 'CHARGE_NOT_FOUND',
        message: 'Cobrança Pix não encontrada.',
        details: { id },
      })
    }

    return this.toResponse(charge)
  }

  private async ensureAccountExists(accountId: string, tenantId: string) {
    const account = await this.prismaService.account.findFirst({
      where: {
        id: accountId,
        tenantId,
        deletedAt: null,
      },
      select: { id: true },
    })

    if (!account) {
      throw new AppHttpException(404, {
        code: 'ACCOUNT_NOT_FOUND',
        message: 'Conta não encontrada.',
        details: { accountId },
      })
    }
  }

  private requireTenantId() {
    const tenantId = this.tenancyService.getTenantId()

    if (!tenantId) {
      throw new AppHttpException(403, {
        code: 'TENANT_CONTEXT_REQUIRED',
        message: 'Esta operação exige contexto de tenant.',
      })
    }

    return tenantId
  }

  private toResponse(charge: {
    id: string
    method: string
    amount: unknown
    currency: string
    status: string
    idempotencyKey: string | null
    merchantReference: string | null
    expiresAt: Date | null
    pixEmv: string | null
    accountId: string
    tenantId: string
    createdAt: Date
    paidAt: Date | null
    canceledAt: Date | null
  }): PixChargeResponse {
    if (charge.method !== 'PIX') {
      throw new AppHttpException(500, {
        code: 'INVALID_CHARGE_METHOD',
        message: 'Método da cobrança inválido para operação Pix.',
      })
    }

    return {
      ...charge,
      method: 'PIX',
      amount: this.toAmount(charge.amount),
    }
  }

  private toAmount(value: unknown) {
    return Math.round((Number(value) + Number.EPSILON) * 100) / 100
  }

  private isUniqueConstraintError(error: unknown) {
    if (typeof error !== 'object' || error === null) {
      return false
    }

    return (
      'code' in error &&
      typeof error.code === 'string' &&
      error.code === 'P2002'
    )
  }
}
