import { Injectable } from '@nestjs/common'

import { AppHttpException } from '@/common/errors/app-http.exception'
import type { UserPayload } from '@/modules/auth/strategies/jwt.strategy'
import type {
  CreateBoletoInput,
  ListBoletosQuery,
} from '@/modules/boleto/schemas/boleto.schema'
import { PrismaService } from '@/modules/prisma/prisma.service'

@Injectable()
export class BoletoService {
  constructor(private readonly prismaService: PrismaService) {}

  async create(input: CreateBoletoInput, actor: UserPayload) {
    const { tenantId, accountId } = await this.resolveUserAccount(actor)

    const created = await this.prismaService.charge.create({
      data: {
        method: 'BANK_SLIP',
        amount: input.amount,
        currency: input.currency,
        status: 'ACTIVE',
        merchantReference: input.merchantReference ?? null,
        idempotencyKey: input.idempotencyKey ?? null,
        expiresAt: input.expiresAt ?? null,
        accountId,
        tenantId,
      },
      select: this.chargeSelect(),
    })

    return this.toResponse(created)
  }

  async findAll(query: ListBoletosQuery, actor: UserPayload) {
    const { tenantId, accountId } = await this.resolveUserAccount(actor)
    const skip = (query.page - 1) * query.limit
    const where = {
      tenantId,
      accountId,
      method: 'BANK_SLIP' as const,
      ...(query.status ? { status: query.status } : {}),
    }

    const [total, boletos] = await this.prismaService.$transaction([
      this.prismaService.charge.count({ where }),
      this.prismaService.charge.findMany({
        where,
        select: this.chargeSelect(),
        orderBy: { createdAt: 'desc' },
        skip,
        take: query.limit,
      }),
    ])

    return {
      total,
      boletos: boletos.map((item) => this.toResponse(item)),
    }
  }

  async pay(id: string, actor: UserPayload) {
    const { tenantId, accountId } = await this.resolveUserAccount(actor)

    const updated = await this.prismaService.$transaction(async (tx) => {
      const boleto = await tx.charge.findFirst({
        where: {
          id,
          tenantId,
          accountId,
          method: 'BANK_SLIP',
        },
        select: this.chargeSelect(),
      })

      if (!boleto) {
        throw new AppHttpException(404, {
          code: 'BOLETO_NOT_FOUND',
          message: 'Boleto não encontrado.',
          details: { id },
        })
      }

      if (boleto.status === 'PAID') {
        return boleto
      }

      if (boleto.status === 'EXPIRED' || boleto.status === 'CANCELED') {
        throw new AppHttpException(409, {
          code: 'BOLETO_NOT_PAYABLE',
          message: 'Boleto não pode ser pago no status atual.',
          details: { id, status: boleto.status },
        })
      }

      const paid = await tx.charge.update({
        where: { id },
        data: {
          status: 'PAID',
          paidAt: new Date(),
        },
        select: this.chargeSelect(),
      })

      await tx.movement.create({
        data: {
          type: 'IN',
          method: 'BANK_SLIP',
          amount: Number(paid.amount),
          feeAmount: 0,
          netAmount: Number(paid.amount),
          currency: paid.currency,
          status: 'SETTLED',
          occurredAt: new Date(),
          idempotencyKey: `boleto-pay:${paid.id}`,
          accountId,
          chargeId: paid.id,
          tenantId,
        },
        select: { id: true },
      })

      return paid
    })

    return this.toResponse(updated)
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

  private chargeSelect() {
    return {
      id: true,
      method: true,
      amount: true,
      currency: true,
      status: true,
      merchantReference: true,
      idempotencyKey: true,
      expiresAt: true,
      paidAt: true,
      canceledAt: true,
      accountId: true,
      tenantId: true,
      createdAt: true,
    }
  }

  private toResponse(charge: {
    id: string
    method: string
    amount: unknown
    currency: string
    status: 'NEW' | 'ACTIVE' | 'PAID' | 'EXPIRED' | 'CANCELED'
    merchantReference: string | null
    idempotencyKey: string | null
    expiresAt: Date | null
    paidAt: Date | null
    canceledAt: Date | null
    accountId: string
    tenantId: string
    createdAt: Date
  }) {
    return {
      ...charge,
      method: 'BANK_SLIP' as const,
      amount: this.toAmount(charge.amount),
    }
  }

  private toAmount(value: unknown) {
    return Math.round((Number(value) + Number.EPSILON) * 100) / 100
  }
}
