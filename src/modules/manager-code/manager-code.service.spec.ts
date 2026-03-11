import { Test } from '@nestjs/testing'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { AppHttpException } from '@/common/errors/app-http.exception'
import type { UserPayload } from '@/modules/auth/strategies/jwt.strategy'
import { LoggerService } from '@/modules/logger/logger.service'
import { ManagerCodeService } from '@/modules/manager-code/manager-code.service'
import { MessageBrokerService } from '@/modules/message-broker/message-broker.service'
import { PrismaService } from '@/modules/prisma/prisma.service'
import { TenancyService } from '@/modules/tenancy/tenancy.service'

describe('ManagerCodeService', () => {
  let service: ManagerCodeService

  const prismaService = {
    accountManagerCode: {
      create: vi.fn(),
      count: vi.fn(),
      findMany: vi.fn(),
      findFirst: vi.fn(),
      update: vi.fn(),
    },
    $transaction: vi.fn(),
  }

  const tenancyService = {
    getTenantId: vi.fn(),
  }

  const messageBrokerService = {
    publish: vi.fn(),
  }

  const logger = {
    warn: vi.fn(),
  }

  const actor: UserPayload = {
    sub: '11111111-1111-4111-8111-111111111111',
    scope: 'tenant',
    tenantId: '22222222-2222-4222-8222-222222222222',
    roles: ['MANAGER'],
    permissions: [
      'manager-codes:create',
      'manager-codes:read',
      'manager-codes:revoke',
    ],
  }

  beforeEach(async () => {
    vi.clearAllMocks()

    tenancyService.getTenantId.mockReturnValue(
      '22222222-2222-4222-8222-222222222222',
    )

    const moduleRef = await Test.createTestingModule({
      providers: [
        ManagerCodeService,
        { provide: PrismaService, useValue: prismaService },
        { provide: TenancyService, useValue: tenancyService },
        { provide: MessageBrokerService, useValue: messageBrokerService },
        { provide: LoggerService, useValue: logger },
      ],
    }).compile()

    service = moduleRef.get(ManagerCodeService)
  })

  it('creates a manager code with unlimited defaults', async () => {
    prismaService.accountManagerCode.create.mockResolvedValueOnce({
      id: '33333333-3333-4333-8333-333333333333',
      code: 'ABCDEFGHJK',
      managerId: actor.sub,
      maxUsers: null,
      isUnlimited: true,
      usedCount: 0,
      status: 'ACTIVE',
      validFrom: new Date('2026-03-10T00:00:00.000Z'),
      validTo: null,
      tenantId: '22222222-2222-4222-8222-222222222222',
      createdAt: new Date('2026-03-10T00:00:00.000Z'),
      updatedAt: new Date('2026-03-10T00:00:00.000Z'),
    })

    const result = await service.create({}, actor)

    expect(result.isUnlimited).toBe(true)
    expect(prismaService.accountManagerCode.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          tenantId: '22222222-2222-4222-8222-222222222222',
          managerId: actor.sub,
          isUnlimited: true,
          maxUsers: null,
        }),
      }),
    )
    expect(messageBrokerService.publish).toHaveBeenCalledWith(
      'manager-codes.created',
      expect.objectContaining({ managerId: actor.sub }),
    )
  })

  it('lists manager codes with pagination', async () => {
    prismaService.$transaction.mockResolvedValueOnce([
      1,
      [
        {
          id: '33333333-3333-4333-8333-333333333333',
          code: 'ABCDEFGHJK',
          managerId: actor.sub,
          maxUsers: 10,
          isUnlimited: false,
          usedCount: 2,
          status: 'ACTIVE',
          validFrom: new Date('2026-03-10T00:00:00.000Z'),
          validTo: null,
          tenantId: '22222222-2222-4222-8222-222222222222',
          createdAt: new Date('2026-03-10T00:00:00.000Z'),
          updatedAt: new Date('2026-03-10T00:00:00.000Z'),
        },
      ],
    ])

    const result = await service.list({ page: 1, limit: 20 }, actor)

    expect(result.total).toBe(1)
    expect(result.codes).toHaveLength(1)
    expect(prismaService.$transaction).toHaveBeenCalledOnce()
  })

  it('throws MANAGER_CODE_NOT_FOUND when revoking missing code', async () => {
    prismaService.accountManagerCode.findFirst.mockResolvedValueOnce(null)

    const action = service.revoke('33333333-3333-4333-8333-333333333333', actor)

    await expect(action).rejects.toBeInstanceOf(AppHttpException)
    await expect(action).rejects.toMatchObject({ status: 404 })
  })

  it('throws MANAGER_CODE_LIMIT_EXCEEDED for exhausted limited code', async () => {
    prismaService.accountManagerCode.findFirst.mockResolvedValueOnce({
      id: '33333333-3333-4333-8333-333333333333',
      code: 'ABCDEFGHJK',
      managerId: actor.sub,
      maxUsers: 2,
      isUnlimited: false,
      usedCount: 2,
      status: 'ACTIVE',
      validFrom: new Date('2026-03-01T00:00:00.000Z'),
      validTo: new Date('2026-04-01T00:00:00.000Z'),
    })

    const action = service.validateForOnboarding(
      '22222222-2222-4222-8222-222222222222',
      'abcdefghjk',
    )

    await expect(action).rejects.toBeInstanceOf(AppHttpException)
    await expect(action).rejects.toMatchObject({ status: 400 })
  })
})
