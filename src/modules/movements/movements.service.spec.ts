import { beforeEach, describe, expect, it, vi } from 'vitest'

import { AppHttpException } from '@/common/errors/app-http.exception'
import type { UserPayload } from '@/modules/auth/strategies/jwt.strategy'
import { MovementsService } from '@/modules/movements/movements.service'
import type { ListMovementsQuery } from '@/modules/movements/schemas/movements.schema'

describe('MovementsService', () => {
  let service: MovementsService

  const prismaService = {
    user: {
      findFirst: vi.fn(),
    },
    movement: {
      count: vi.fn(),
      findMany: vi.fn(),
    },
    $transaction: vi.fn(),
  }

  const actor: UserPayload = {
    sub: '11111111-1111-4111-8111-111111111111',
    scope: 'tenant',
    tenantId: '22222222-2222-4222-8222-222222222222',
    roles: ['CLIENT'],
    permissions: ['movements:read'],
  }

  const query: ListMovementsQuery = {
    page: 1,
    limit: 20,
  }

  beforeEach(() => {
    vi.clearAllMocks()
    service = new MovementsService(prismaService as never)
  })

  it('should be able to list movements from authenticated user account', async () => {
    prismaService.user.findFirst.mockResolvedValueOnce({
      id: '11111111-1111-4111-8111-111111111111',
      accountId: '33333333-3333-4333-8333-333333333333',
    })

    prismaService.$transaction.mockResolvedValueOnce([
      1,
      [
        {
          id: '44444444-4444-4444-8444-444444444444',
          type: 'IN',
          method: 'PIX',
          amount: '120.5',
          feeAmount: '2',
          netAmount: '118.5',
          currency: 'BRL',
          status: 'SETTLED',
          occurredAt: new Date('2026-03-08T00:00:00.000Z'),
          chargeId: null,
          idempotencyKey: 'idem-123',
          createdAt: new Date('2026-03-08T00:00:00.000Z'),
        },
      ],
    ])

    const result = await service.list(actor, query)

    expect(result.total).toBe(1)
    expect(result.movements).toHaveLength(1)
    expect(result.movements[0].amount).toBe(120.5)
    expect(prismaService.user.findFirst).toHaveBeenCalledWith({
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
  })

  it('should throw TENANT_CONTEXT_REQUIRED when actor is not tenant-scoped', async () => {
    const action = service.list(
      {
        sub: '11111111-1111-4111-8111-111111111111',
        scope: 'platform',
        roles: ['ADMIN'],
      },
      query,
    )

    await expect(action).rejects.toMatchObject({ status: 403 })
  })

  it('should throw USER_ACCOUNT_NOT_FOUND when user has no account', async () => {
    prismaService.user.findFirst.mockResolvedValueOnce({
      id: '11111111-1111-4111-8111-111111111111',
      accountId: null,
    })

    const action = service.list(actor, query)

    await expect(action).rejects.toBeInstanceOf(AppHttpException)
    await expect(action).rejects.toMatchObject({ status: 404 })
  })

  it('should apply filters and pagination on movements list', async () => {
    prismaService.user.findFirst.mockResolvedValueOnce({
      id: '11111111-1111-4111-8111-111111111111',
      accountId: '33333333-3333-4333-8333-333333333333',
    })

    prismaService.$transaction.mockResolvedValueOnce([0, []])

    await service.list(actor, {
      page: 2,
      limit: 10,
      status: 'SETTLED',
      method: 'PIX',
      type: 'IN',
      from: new Date('2026-03-01T00:00:00.000Z'),
      to: new Date('2026-03-31T23:59:59.999Z'),
    })

    expect(prismaService.movement.count).toHaveBeenCalledWith({
      where: {
        tenantId: '22222222-2222-4222-8222-222222222222',
        accountId: '33333333-3333-4333-8333-333333333333',
        status: 'SETTLED',
        method: 'PIX',
        type: 'IN',
        occurredAt: {
          gte: new Date('2026-03-01T00:00:00.000Z'),
          lte: new Date('2026-03-31T23:59:59.999Z'),
        },
      },
    })

    expect(prismaService.movement.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        skip: 10,
        take: 10,
      }),
    )
  })
})
