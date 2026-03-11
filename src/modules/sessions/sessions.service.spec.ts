import { Test } from '@nestjs/testing'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { AppHttpException } from '@/common/errors/app-http.exception'
import type { UserPayload } from '@/modules/auth/strategies/jwt.strategy'
import { CacheService } from '@/modules/cache/cache.service'
import { EnvService } from '@/modules/env/env.service'
import { LoggerService } from '@/modules/logger/logger.service'
import { MessageBrokerService } from '@/modules/message-broker/message-broker.service'
import { PrismaService } from '@/modules/prisma/prisma.service'
import { SessionsService } from '@/modules/sessions/sessions.service'

describe('SessionsService', () => {
  let service: SessionsService

  const prismaService = {
    session: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
    },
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
    debug: vi.fn(),
    log: vi.fn(),
  }

  const tenantActor: UserPayload = {
    sub: '11111111-1111-4111-8111-111111111111',
    scope: 'tenant',
    tenantId: '22222222-2222-4222-8222-222222222222',
    roles: ['MANAGER'],
    permissions: ['sessions:read', 'sessions:revoke'],
  }

  beforeEach(async () => {
    vi.clearAllMocks()

    envService.get.mockReturnValue(60)
    cacheService.getJson.mockResolvedValue(null)
    cacheService.setJson.mockResolvedValue(null)
    cacheService.deleteByPrefix.mockResolvedValue(null)
    messageBrokerService.publish.mockResolvedValue(null)

    const moduleRef = await Test.createTestingModule({
      providers: [
        SessionsService,
        { provide: PrismaService, useValue: prismaService },
        { provide: EnvService, useValue: envService },
        { provide: CacheService, useValue: cacheService },
        { provide: MessageBrokerService, useValue: messageBrokerService },
        { provide: LoggerService, useValue: logger },
      ],
    }).compile()

    service = moduleRef.get(SessionsService)
  })

  it('returns sessions list from cache when available', async () => {
    cacheService.getJson.mockResolvedValueOnce({
      userId: tenantActor.sub,
      sessions: [{ id: 'session-1' }],
    })

    const result = await service.list(tenantActor)

    expect(result.userId).toBe(tenantActor.sub)
    expect(result.sessions).toHaveLength(1)
    expect(prismaService.session.findMany).not.toHaveBeenCalled()
  })

  it('throws INSUFFICIENT_ROLE_SCOPE when tenant actor queries another user', async () => {
    const action = service.list(
      tenantActor,
      '99999999-9999-4999-8999-999999999999',
    )

    await expect(action).rejects.toBeInstanceOf(AppHttpException)
    await expect(action).rejects.toMatchObject({ status: 403 })
  })

  it('revokes one session and publishes event', async () => {
    prismaService.session.findUnique.mockResolvedValueOnce({
      id: 'session-1',
      userId: tenantActor.sub,
      revokedAt: null,
    })

    prismaService.session.update.mockResolvedValueOnce({
      id: 'session-1',
      userId: tenantActor.sub,
      revokedAt: new Date('2026-03-10T00:00:00.000Z'),
    })

    const result = await service.revokeOne(tenantActor, 'session-1')

    expect(result.revoked).toBe(true)
    expect(result.sessionId).toBe('session-1')
    expect(messageBrokerService.publish).toHaveBeenCalledWith(
      'sessions.revoked',
      expect.objectContaining({ sessionId: 'session-1' }),
    )
  })

  it('revokes all active sessions for actor user', async () => {
    prismaService.session.updateMany.mockResolvedValueOnce({ count: 3 })

    const result = await service.revokeAll(tenantActor)

    expect(result.userId).toBe(tenantActor.sub)
    expect(result.revokedCount).toBe(3)
    expect(messageBrokerService.publish).toHaveBeenCalledWith(
      'sessions.revokedAll',
      expect.objectContaining({ revokedCount: 3 }),
    )
  })
})
