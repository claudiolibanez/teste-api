import { beforeEach, describe, expect, it, vi } from 'vitest'

import { AppHttpException } from '@/common/errors/app-http.exception'
import type { UserPayload } from '@/modules/auth/strategies/jwt.strategy'
import { BoletoService } from '@/modules/boleto/boleto.service'
import type {
  CreateBoletoInput,
  ListBoletosQuery,
} from '@/modules/boleto/schemas/boleto.schema'

describe('BoletoService', () => {
  let service: BoletoService

  const prismaService = {
    user: {
      findFirst: vi.fn(),
    },
    charge: {
      create: vi.fn(),
      count: vi.fn(),
      findMany: vi.fn(),
      findFirst: vi.fn(),
      update: vi.fn(),
    },
    movement: {
      create: vi.fn(),
    },
    $transaction: vi.fn(),
  }

  const actor: UserPayload = {
    sub: '11111111-1111-4111-8111-111111111111',
    scope: 'tenant',
    tenantId: '22222222-2222-4222-8222-222222222222',
    roles: ['CLIENT'],
    permissions: ['boletos:create', 'boletos:read', 'boletos:pay'],
  }

  beforeEach(() => {
    vi.clearAllMocks()
    service = new BoletoService(prismaService as never)
  })

  it('should create boleto for authenticated user account', async () => {
    const input: CreateBoletoInput = {
      amount: 150.75,
      currency: 'BRL',
      merchantReference: 'order-123',
    }

    prismaService.user.findFirst.mockResolvedValueOnce({
      id: actor.sub,
      accountId: '33333333-3333-4333-8333-333333333333',
    })
    prismaService.charge.create.mockResolvedValueOnce({
      id: '44444444-4444-4444-8444-444444444444',
      method: 'BANK_SLIP',
      amount: '150.75',
      currency: 'BRL',
      status: 'ACTIVE',
      merchantReference: 'order-123',
      idempotencyKey: null,
      expiresAt: null,
      paidAt: null,
      canceledAt: null,
      accountId: '33333333-3333-4333-8333-333333333333',
      tenantId: actor.tenantId,
      createdAt: new Date('2026-03-08T00:00:00.000Z'),
    })

    const result = await service.create(input, actor)

    expect(result.method).toBe('BANK_SLIP')
    expect(result.amount).toBe(150.75)
  })

  it('should list boletos (created and paid) from own account', async () => {
    const query: ListBoletosQuery = { page: 1, limit: 20 }

    prismaService.user.findFirst.mockResolvedValueOnce({
      id: actor.sub,
      accountId: '33333333-3333-4333-8333-333333333333',
    })
    prismaService.$transaction.mockResolvedValueOnce([
      2,
      [
        {
          id: '44444444-4444-4444-8444-444444444444',
          method: 'BANK_SLIP',
          amount: '100',
          currency: 'BRL',
          status: 'ACTIVE',
          merchantReference: null,
          idempotencyKey: null,
          expiresAt: null,
          paidAt: null,
          canceledAt: null,
          accountId: '33333333-3333-4333-8333-333333333333',
          tenantId: actor.tenantId,
          createdAt: new Date('2026-03-08T00:00:00.000Z'),
        },
        {
          id: '55555555-5555-4555-8555-555555555555',
          method: 'BANK_SLIP',
          amount: '200',
          currency: 'BRL',
          status: 'PAID',
          merchantReference: null,
          idempotencyKey: null,
          expiresAt: null,
          paidAt: new Date('2026-03-08T10:00:00.000Z'),
          canceledAt: null,
          accountId: '33333333-3333-4333-8333-333333333333',
          tenantId: actor.tenantId,
          createdAt: new Date('2026-03-07T00:00:00.000Z'),
        },
      ],
    ])

    const result = await service.findAll(query, actor)

    expect(result.total).toBe(2)
    expect(result.boletos).toHaveLength(2)
    expect(result.boletos[1].status).toBe('PAID')
  })

  it('should pay boleto and create movement when boleto is active', async () => {
    prismaService.user.findFirst.mockResolvedValueOnce({
      id: actor.sub,
      accountId: '33333333-3333-4333-8333-333333333333',
    })

    prismaService.$transaction.mockImplementationOnce(async (cb: any) =>
      cb({
        charge: {
          findFirst: vi.fn().mockResolvedValueOnce({
            id: '44444444-4444-4444-8444-444444444444',
            method: 'BANK_SLIP',
            amount: '100',
            currency: 'BRL',
            status: 'ACTIVE',
            merchantReference: null,
            idempotencyKey: null,
            expiresAt: null,
            paidAt: null,
            canceledAt: null,
            accountId: '33333333-3333-4333-8333-333333333333',
            tenantId: actor.tenantId,
            createdAt: new Date('2026-03-08T00:00:00.000Z'),
          }),
          update: vi.fn().mockResolvedValueOnce({
            id: '44444444-4444-4444-8444-444444444444',
            method: 'BANK_SLIP',
            amount: '100',
            currency: 'BRL',
            status: 'PAID',
            merchantReference: null,
            idempotencyKey: null,
            expiresAt: null,
            paidAt: new Date('2026-03-08T12:00:00.000Z'),
            canceledAt: null,
            accountId: '33333333-3333-4333-8333-333333333333',
            tenantId: actor.tenantId,
            createdAt: new Date('2026-03-08T00:00:00.000Z'),
          }),
        },
        movement: {
          create: vi.fn().mockResolvedValueOnce({ id: 'movement-1' }),
        },
      }),
    )

    const result = await service.pay(
      '44444444-4444-4444-8444-444444444444',
      actor,
    )

    expect(result.status).toBe('PAID')
  })

  it('should reject pay when boleto is canceled', async () => {
    prismaService.user.findFirst.mockResolvedValueOnce({
      id: actor.sub,
      accountId: '33333333-3333-4333-8333-333333333333',
    })

    prismaService.$transaction.mockImplementationOnce(async (cb: any) =>
      cb({
        charge: {
          findFirst: vi.fn().mockResolvedValueOnce({
            id: '44444444-4444-4444-8444-444444444444',
            method: 'BANK_SLIP',
            amount: '100',
            currency: 'BRL',
            status: 'CANCELED',
            accountId: '33333333-3333-4333-8333-333333333333',
            tenantId: actor.tenantId,
          }),
        },
        movement: { create: vi.fn() },
      }),
    )

    const action = service.pay('44444444-4444-4444-8444-444444444444', actor)

    await expect(action).rejects.toBeInstanceOf(AppHttpException)
    await expect(action).rejects.toMatchObject({ status: 409 })
  })
})
