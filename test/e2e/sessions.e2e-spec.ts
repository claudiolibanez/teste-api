import type {
  CanActivate,
  ExecutionContext,
  INestApplication,
} from '@nestjs/common'
import { Injectable } from '@nestjs/common'
import { APP_GUARD } from '@nestjs/core'
import { Test } from '@nestjs/testing'
import request from 'supertest'
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'

import type { UserPayload } from '@/modules/auth/strategies/jwt.strategy'
import { SessionsController } from '@/modules/sessions/sessions.controller'
import { SessionsService } from '@/modules/sessions/sessions.service'

const currentUser: UserPayload = {
  sub: '11111111-1111-4111-8111-111111111111',
  scope: 'tenant',
  tenantId: '22222222-2222-4222-8222-222222222222',
  roles: ['MANAGER'],
  permissions: ['sessions:read', 'sessions:revoke'],
}

@Injectable()
class AuthStubGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest()
    req.user = currentUser
    return true
  }
}

describe('Sessions e2e', () => {
  let app: INestApplication
  let httpServer: ReturnType<INestApplication['getHttpServer']>

  const sessionsService = {
    list: vi.fn(),
    revokeOne: vi.fn(),
    revokeAll: vi.fn(),
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [SessionsController],
      providers: [
        { provide: SessionsService, useValue: sessionsService },
        { provide: APP_GUARD, useClass: AuthStubGuard },
      ],
    }).compile()

    app = moduleRef.createNestApplication()
    await app.init()
    httpServer = app.getHttpServer()
  })

  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterAll(async () => {
    await app.close()
  })

  it('should list sessions via GET /sessions', async () => {
    sessionsService.list.mockResolvedValueOnce({
      userId: currentUser.sub,
      sessions: [{ id: 'session-1', userId: currentUser.sub }],
    })

    const response = await request(httpServer).get('/sessions').expect(200)

    expect(response.body.userId).toBe(currentUser.sub)
    expect(response.body.sessions).toHaveLength(1)
    expect(sessionsService.list).toHaveBeenCalledOnce()
    const [listActor] = sessionsService.list.mock.calls[0]
    expect(listActor).toEqual(currentUser)
  })

  it('should revoke one session via DELETE /sessions/:id', async () => {
    sessionsService.revokeOne.mockResolvedValueOnce({
      revoked: true,
      sessionId: '33333333-3333-4333-8333-333333333333',
      userId: currentUser.sub,
      revokedAt: '2026-03-10T00:00:00.000Z',
    })

    const response = await request(httpServer)
      .delete('/sessions/33333333-3333-4333-8333-333333333333')
      .expect(200)

    expect(response.body.revoked).toBe(true)
    expect(sessionsService.revokeOne).toHaveBeenCalledOnce()
    const [revokeActor, revokeSessionId] =
      sessionsService.revokeOne.mock.calls[0]
    expect(revokeActor).toEqual(currentUser)
    expect(revokeSessionId).toBe('33333333-3333-4333-8333-333333333333')
  })

  it('should return 400 for invalid revoke session id', async () => {
    await request(httpServer).delete('/sessions/not-uuid').expect(400)

    expect(sessionsService.revokeOne).not.toHaveBeenCalled()
  })
})
