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
import { ProfileController } from '@/modules/profile/profile.controller'
import { ProfileService } from '@/modules/profile/profile.service'

const currentUser: UserPayload = {
  sub: '11111111-1111-4111-8111-111111111111',
  scope: 'tenant',
  tenantId: '22222222-2222-4222-8222-222222222222',
  roles: ['MANAGER'],
  permissions: ['profile:read'],
}

@Injectable()
class AuthStubGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest()
    req.user = currentUser
    return true
  }
}

describe('Profile e2e', () => {
  let app: INestApplication
  let httpServer: ReturnType<INestApplication['getHttpServer']>

  const profileService = {
    me: vi.fn(),
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [ProfileController],
      providers: [
        { provide: ProfileService, useValue: profileService },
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

  it('should return profile via GET /profile/me', async () => {
    profileService.me.mockResolvedValueOnce({
      id: currentUser.sub,
      name: 'Manager Name',
      email: 'manager@example.com',
      role: 'MANAGER',
      status: 'ACTIVE',
      isVerified: true,
      accountId: '33333333-3333-4333-8333-333333333333',
      tenantId: currentUser.tenantId,
      scope: 'tenant',
      roles: currentUser.roles,
      permissions: currentUser.permissions,
    })

    const response = await request(httpServer).get('/profile/me').expect(200)

    expect(response.body.email).toBe('manager@example.com')
    expect(profileService.me).toHaveBeenCalledWith(currentUser)
  })
})
