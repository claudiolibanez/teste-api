import { Test } from '@nestjs/testing'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { AppHttpException } from '@/common/errors/app-http.exception'
import type { UserPayload } from '@/modules/auth/strategies/jwt.strategy'
import { BaseFeesService } from '@/modules/base-fees/base-fees.service'
import { FeesService } from '@/modules/fees/fees.service'
import { LoggerService } from '@/modules/logger/logger.service'
import { MessageBrokerService } from '@/modules/message-broker/message-broker.service'
import { PrismaService } from '@/modules/prisma/prisma.service'
import { TenancyService } from '@/modules/tenancy/tenancy.service'

describe('FeesService', () => {
  let service: FeesService

  const prismaService = {
    feePlan: {
      findFirst: vi.fn(),
      create: vi.fn(),
      findMany: vi.fn(),
      update: vi.fn(),
    },
    feePolicy: {
      findFirst: vi.fn(),
      update: vi.fn(),
    },
  }

  const tenancyService = {
    getTenantId: vi.fn(),
  }

  const baseFeesService = {
    resolve: vi.fn(),
  }

  const messageBrokerService = {
    publish: vi.fn(),
  }

  const logger = {
    warn: vi.fn(),
  }

  const platformActor: UserPayload = {
    sub: '11111111-1111-4111-8111-111111111111',
    scope: 'platform',
    roles: ['ADMIN'],
    permissions: ['fees:global-manage', 'fees:read'],
  }

  beforeEach(async () => {
    vi.clearAllMocks()

    tenancyService.getTenantId.mockReturnValue(
      '22222222-2222-4222-8222-222222222222',
    )
    messageBrokerService.publish.mockResolvedValue(null)

    const moduleRef = await Test.createTestingModule({
      providers: [
        FeesService,
        { provide: PrismaService, useValue: prismaService },
        { provide: TenancyService, useValue: tenancyService },
        { provide: BaseFeesService, useValue: baseFeesService },
        { provide: MessageBrokerService, useValue: messageBrokerService },
        { provide: LoggerService, useValue: logger },
      ],
    }).compile()

    service = moduleRef.get(FeesService)
  })

  it('creates fee plan when name is available', async () => {
    prismaService.feePlan.findFirst.mockResolvedValueOnce(null)
    prismaService.feePlan.create.mockResolvedValueOnce({
      id: '33333333-3333-4333-8333-333333333333',
      name: 'Default Fees',
      description: null,
      active: true,
      validFrom: new Date('2026-03-10T00:00:00.000Z'),
      validTo: null,
      tenantId: '22222222-2222-4222-8222-222222222222',
      createdAt: new Date('2026-03-10T00:00:00.000Z'),
      updatedAt: new Date('2026-03-10T00:00:00.000Z'),
    })

    const result = await service.createPlan(
      {
        tenantId: '22222222-2222-4222-8222-222222222222',
        name: 'Default Fees',
      },
      platformActor,
    )

    expect(result.name).toBe('Default Fees')
    expect(messageBrokerService.publish).toHaveBeenCalledWith(
      'fees.plan.created',
      expect.objectContaining({
        feePlanId: '33333333-3333-4333-8333-333333333333',
      }),
    )
  })

  it('throws FEE_PLAN_NAME_ALREADY_IN_USE when plan name exists', async () => {
    prismaService.feePlan.findFirst.mockResolvedValueOnce({
      id: 'existing-plan-id',
    })

    const action = service.createPlan(
      {
        tenantId: '22222222-2222-4222-8222-222222222222',
        name: 'Default Fees',
      },
      platformActor,
    )

    await expect(action).rejects.toBeInstanceOf(AppHttpException)
    await expect(action).rejects.toMatchObject({ status: 409 })
  })

  it('lists fee plans by tenant', async () => {
    prismaService.feePlan.findMany.mockResolvedValueOnce([
      {
        id: '33333333-3333-4333-8333-333333333333',
        name: 'Default Fees',
        tenantId: '22222222-2222-4222-8222-222222222222',
      },
    ])

    const result = await service.listPlans(
      platformActor,
      '22222222-2222-4222-8222-222222222222',
    )

    expect(result).toHaveLength(1)
  })

  it('updates fee plan using only provided fields', async () => {
    prismaService.feePlan.findFirst.mockResolvedValueOnce({
      id: '33333333-3333-4333-8333-333333333333',
      name: 'Default Fees',
    })
    prismaService.feePlan.update.mockResolvedValueOnce({
      id: '33333333-3333-4333-8333-333333333333',
      name: 'Default Fees',
      description: null,
      active: false,
      validFrom: new Date('2026-03-10T00:00:00.000Z'),
      validTo: null,
      tenantId: '22222222-2222-4222-8222-222222222222',
      createdAt: new Date('2026-03-10T00:00:00.000Z'),
      updatedAt: new Date('2026-03-10T00:00:00.000Z'),
    })

    const result = await service.updatePlan(
      '33333333-3333-4333-8333-333333333333',
      {
        tenantId: '22222222-2222-4222-8222-222222222222',
        active: false,
      },
      platformActor,
    )

    expect(result.active).toBe(false)
    expect(prismaService.feePlan.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ active: false }),
      }),
    )
  })

  it('updates fee policy preserving typed update data', async () => {
    prismaService.feePolicy.findFirst.mockResolvedValueOnce({
      id: '44444444-4444-4444-8444-444444444444',
      accountId: null,
    })
    prismaService.feePolicy.update.mockResolvedValueOnce({
      id: '44444444-4444-4444-8444-444444444444',
      method: 'PIX',
      appliesTo: 'IN',
      percentBps: 0,
      fixedAmount: 0,
      minFee: 0,
      maxFee: 0,
      currency: 'BRL',
      validFrom: new Date('2026-03-10T00:00:00.000Z'),
      validTo: null,
      active: false,
      approvalStatus: 'APPROVED',
      planId: '55555555-5555-4555-8555-555555555555',
      accountId: null,
      tenantId: '22222222-2222-4222-8222-222222222222',
      createdAt: new Date('2026-03-10T00:00:00.000Z'),
      updatedAt: new Date('2026-03-10T00:00:00.000Z'),
    })

    const result = await service.updatePolicy(
      '44444444-4444-4444-8444-444444444444',
      {
        tenantId: '22222222-2222-4222-8222-222222222222',
        active: false,
      },
      platformActor,
    )

    expect(result.active).toBe(false)
    expect(prismaService.feePolicy.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          active: false,
          approvalStatus: 'APPROVED',
        }),
      }),
    )
  })
})
