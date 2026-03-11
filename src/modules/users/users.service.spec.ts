import { Test } from '@nestjs/testing'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { AppHttpException } from '@/common/errors/app-http.exception'
import type { UserPayload } from '@/modules/auth/strategies/jwt.strategy'
import { CacheService } from '@/modules/cache/cache.service'
import { EnvService } from '@/modules/env/env.service'
import { HasherService } from '@/modules/hasher/hasher.service'
import { LoggerService } from '@/modules/logger/logger.service'
import { MessageBrokerService } from '@/modules/message-broker/message-broker.service'
import { PrismaService } from '@/modules/prisma/prisma.service'
import { TenancyService } from '@/modules/tenancy/tenancy.service'
import { UsersService } from '@/modules/users/users.service'

describe('UsersService', () => {
  let service: UsersService

  const prismaService = {
    user: {
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    account: {
      findFirst: vi.fn(),
    },
    $transaction: vi.fn(),
  }

  const tenancyService = {
    getTenantId: vi.fn(),
    getContext: vi.fn(),
  }

  const hasherService = {
    hash: vi.fn(),
  }

  const envService = {
    get: vi.fn(),
  }

  const cacheService = {
    getJson: vi.fn(),
    setJson: vi.fn(),
    deleteByPrefix: vi.fn(),
  }

  const messageBrokerService = {
    publish: vi.fn(),
  }

  const logger = {
    log: vi.fn(),
    warn: vi.fn(),
    debug: vi.fn(),
  }

  const actor: UserPayload = {
    sub: '11111111-1111-4111-8111-111111111111',
    scope: 'tenant',
    tenantId: '22222222-2222-4222-8222-222222222222',
    roles: ['ADMIN'],
    permissions: ['users:read', 'users:create'],
  }

  beforeEach(async () => {
    vi.clearAllMocks()

    tenancyService.getTenantId.mockReturnValue(
      '22222222-2222-4222-8222-222222222222',
    )
    tenancyService.getContext.mockReturnValue({
      isPlatform: false,
      tenantId: '22222222-2222-4222-8222-222222222222',
    })
    envService.get.mockReturnValue(60)
    cacheService.getJson.mockResolvedValue(null)
    cacheService.setJson.mockResolvedValue(null)
    cacheService.deleteByPrefix.mockResolvedValue(null)
    messageBrokerService.publish.mockResolvedValue(null)

    const moduleRef = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: PrismaService, useValue: prismaService },
        { provide: TenancyService, useValue: tenancyService },
        { provide: HasherService, useValue: hasherService },
        { provide: EnvService, useValue: envService },
        { provide: CacheService, useValue: cacheService },
        { provide: MessageBrokerService, useValue: messageBrokerService },
        { provide: LoggerService, useValue: logger },
      ],
    }).compile()

    service = moduleRef.get(UsersService)
  })

  it('throws USER_EMAIL_ALREADY_IN_USE when creating with existing email', async () => {
    prismaService.user.findFirst.mockResolvedValueOnce({
      id: 'existing-user-id',
    })

    const action = service.create({
      name: 'User Name',
      email: 'user@example.com',
      password: 'StrongPass#123',
      role: 'MANAGER',
      status: 'ACTIVE',
      isVerified: true,
    })

    await expect(action).rejects.toBeInstanceOf(AppHttpException)
    await expect(action).rejects.toMatchObject({ status: 409 })
  })

  it('returns users list from cache without querying prisma', async () => {
    cacheService.getJson.mockResolvedValueOnce({
      users: [{ id: 'user-1' }],
      total: 1,
    })

    const result = await service.findAll({ page: 1, limit: 20 }, actor)

    expect(result.total).toBe(1)
    expect(result.users).toHaveLength(1)
    expect(prismaService.$transaction).not.toHaveBeenCalled()
  })

  it('updates user with nullable accountId and invalidates cache', async () => {
    prismaService.user.findFirst.mockResolvedValueOnce({
      id: '33333333-3333-4333-8333-333333333333',
      email: 'user@example.com',
      tenantId: '22222222-2222-4222-8222-222222222222',
    })
    prismaService.user.update.mockResolvedValueOnce({
      id: '33333333-3333-4333-8333-333333333333',
      name: 'User Name',
      email: 'user@example.com',
      role: 'MANAGER',
      status: 'INACTIVE',
      isVerified: true,
      accountId: null,
      tenantId: '22222222-2222-4222-8222-222222222222',
      createdAt: new Date('2026-03-10T00:00:00.000Z'),
      updatedAt: new Date('2026-03-10T00:00:00.000Z'),
    })

    const result = await service.update(
      '33333333-3333-4333-8333-333333333333',
      {
        status: 'INACTIVE',
        accountId: null,
      },
      actor,
    )

    expect(result.status).toBe('INACTIVE')
    expect(prismaService.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: 'INACTIVE',
          accountId: null,
        }),
      }),
    )
    expect(cacheService.deleteByPrefix).toHaveBeenCalled()
    expect(messageBrokerService.publish).toHaveBeenCalledWith(
      'users.updated',
      expect.objectContaining({ id: '33333333-3333-4333-8333-333333333333' }),
    )
  })
})
