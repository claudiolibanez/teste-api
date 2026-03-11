import { Test } from '@nestjs/testing'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { AppHttpException } from '@/common/errors/app-http.exception'
import type { UserPayload } from '@/modules/auth/strategies/jwt.strategy'
import { BaseComissionsService } from '@/modules/base-comissions/base-comissions.service'
import { ComissionsService } from '@/modules/comissions/comissions.service'
import { LoggerService } from '@/modules/logger/logger.service'
import { MessageBrokerService } from '@/modules/message-broker/message-broker.service'
import { PrismaService } from '@/modules/prisma/prisma.service'
import { TenancyService } from '@/modules/tenancy/tenancy.service'

describe('ComissionsService', () => {
  let service: ComissionsService

  const prismaService = {
    commissionPlan: {
      findFirst: vi.fn(),
      create: vi.fn(),
      findMany: vi.fn(),
      update: vi.fn(),
    },
    commissionPolicy: {
      findFirst: vi.fn(),
      update: vi.fn(),
    },
  }

  const tenancyService = {
    getTenantId: vi.fn(),
  }

  const baseComissionsService = {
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
    permissions: ['comissions:global-manage', 'comissions:read'],
  }

  beforeEach(async () => {
    vi.clearAllMocks()

    tenancyService.getTenantId.mockReturnValue(
      '22222222-2222-4222-8222-222222222222',
    )
    messageBrokerService.publish.mockResolvedValue(null)

    const moduleRef = await Test.createTestingModule({
      providers: [
        ComissionsService,
        { provide: PrismaService, useValue: prismaService },
        { provide: TenancyService, useValue: tenancyService },
        { provide: BaseComissionsService, useValue: baseComissionsService },
        { provide: MessageBrokerService, useValue: messageBrokerService },
        { provide: LoggerService, useValue: logger },
      ],
    }).compile()

    service = moduleRef.get(ComissionsService)
  })

  it('creates comission plan when name is available', async () => {
    prismaService.commissionPlan.findFirst.mockResolvedValueOnce(null)
    prismaService.commissionPlan.create.mockResolvedValueOnce({
      id: '33333333-3333-4333-8333-333333333333',
      name: 'Default Comissions',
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
        name: 'Default Comissions',
      },
      platformActor,
    )

    expect(result.name).toBe('Default Comissions')
    expect(messageBrokerService.publish).toHaveBeenCalledWith(
      'comissions.plan.created',
      expect.objectContaining({
        comissionPlanId: '33333333-3333-4333-8333-333333333333',
      }),
    )
  })

  it('throws COMISSION_PLAN_NAME_ALREADY_IN_USE when plan name exists', async () => {
    prismaService.commissionPlan.findFirst.mockResolvedValueOnce({
      id: 'existing-plan-id',
    })

    const action = service.createPlan(
      {
        tenantId: '22222222-2222-4222-8222-222222222222',
        name: 'Default Comissions',
      },
      platformActor,
    )

    await expect(action).rejects.toBeInstanceOf(AppHttpException)
    await expect(action).rejects.toMatchObject({ status: 409 })
  })

  it('lists comission plans by tenant', async () => {
    prismaService.commissionPlan.findMany.mockResolvedValueOnce([
      {
        id: '33333333-3333-4333-8333-333333333333',
        name: 'Default Comissions',
        tenantId: '22222222-2222-4222-8222-222222222222',
      },
    ])

    const result = await service.listPlans(
      platformActor,
      '22222222-2222-4222-8222-222222222222',
    )

    expect(result).toHaveLength(1)
  })

  it('updates comission plan using only provided fields', async () => {
    prismaService.commissionPlan.findFirst.mockResolvedValueOnce({
      id: '33333333-3333-4333-8333-333333333333',
      name: 'Default Comissions',
    })
    prismaService.commissionPlan.update.mockResolvedValueOnce({
      id: '33333333-3333-4333-8333-333333333333',
      name: 'Default Comissions',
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
    expect(prismaService.commissionPlan.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ active: false }),
      }),
    )
  })

  it('updates comission policy preserving typed update data', async () => {
    prismaService.commissionPolicy.findFirst.mockResolvedValueOnce({
      id: '44444444-4444-4444-8444-444444444444',
      accountId: null,
    })
    prismaService.commissionPolicy.update.mockResolvedValueOnce({
      id: '44444444-4444-4444-8444-444444444444',
      method: 'PIX',
      appliesTo: 'OUT',
      base: 'FEE',
      percentBps: 0,
      fixedAmount: 0,
      minCommission: 0,
      maxCommission: 0,
      currency: 'BRL',
      validFrom: new Date('2026-03-10T00:00:00.000Z'),
      validTo: null,
      active: false,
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
    expect(prismaService.commissionPolicy.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ active: false }),
      }),
    )
  })
})
