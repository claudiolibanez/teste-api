import { Injectable } from '@nestjs/common'

import { AppHttpException } from '@/common/errors/app-http.exception'
import type { UserPayload } from '@/modules/auth/strategies/jwt.strategy'
import type {
  ListMovementsQuery,
  ListMovementsResponse,
  MovementResponse,
} from '@/modules/movements/schemas/movements.schema'
import { PrismaService } from '@/modules/prisma/prisma.service'

@Injectable()
export class MovementsService {
  constructor(private readonly prismaService: PrismaService) {}

  async list(
    actor: UserPayload,
    query: ListMovementsQuery,
  ): Promise<ListMovementsResponse> {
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

    const skip = (query.page - 1) * query.limit
    const where = {
      tenantId: actor.tenantId,
      accountId: user.accountId,
      ...(query.status ? { status: query.status } : {}),
      ...(query.method ? { method: query.method } : {}),
      ...(query.type ? { type: query.type } : {}),
      ...(query.from || query.to
        ? {
            occurredAt: {
              ...(query.from ? { gte: query.from } : {}),
              ...(query.to ? { lte: query.to } : {}),
            },
          }
        : {}),
    }

    const [total, movements] = await this.prismaService.$transaction([
      this.prismaService.movement.count({ where }),
      this.prismaService.movement.findMany({
        where,
        select: {
          id: true,
          type: true,
          method: true,
          amount: true,
          feeAmount: true,
          netAmount: true,
          currency: true,
          status: true,
          occurredAt: true,
          chargeId: true,
          idempotencyKey: true,
          createdAt: true,
        },
        orderBy: {
          occurredAt: 'desc',
        },
        skip,
        take: query.limit,
      }),
    ])

    return {
      total,
      movements: movements.map((item) => this.toResponseItem(item)),
    }
  }

  private toResponseItem(item: {
    id: string
    type: 'IN' | 'OUT' | 'REFUND' | 'ADJUST'
    method:
      | 'PIX'
      | 'BANK_SLIP'
      | 'CARD'
      | 'TED'
      | 'DOC'
      | 'WIRE'
      | 'INTRALEDGER'
      | 'INTERNAL'
      | 'MANUAL'
    amount: unknown
    feeAmount: unknown
    netAmount: unknown
    currency: string
    status: 'PENDING' | 'AUTHORIZED' | 'SETTLED' | 'FAILED' | 'CANCELED'
    occurredAt: Date
    chargeId: string | null
    idempotencyKey: string | null
    createdAt: Date
  }): MovementResponse {
    return {
      ...item,
      amount: this.toAmount(item.amount),
      feeAmount: this.toAmount(item.feeAmount),
      netAmount: this.toAmount(item.netAmount),
    }
  }

  private toAmount(value: unknown) {
    return Math.round((Number(value) + Number.EPSILON) * 100) / 100
  }
}
