import type {
  CanActivate,
  ExecutionContext,
  INestApplication,
} from '@nestjs/common'
import { Injectable } from '@nestjs/common'
import { APP_GUARD, APP_PIPE } from '@nestjs/core'
import { Test } from '@nestjs/testing'
import { ZodValidationPipe } from 'nestjs-zod'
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
import { ManagerCodeController } from '@/modules/manager-code/manager-code.controller'
import { ManagerCodeService } from '@/modules/manager-code/manager-code.service'

const currentUser: UserPayload = {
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

@Injectable()
class AuthStubGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest()
    req.user = currentUser
    return true
  }
}

describe('Manager Codes e2e', () => {
  let app: INestApplication
  let httpServer: ReturnType<INestApplication['getHttpServer']>

  const managerCodeService = {
    create: vi.fn(),
    list: vi.fn(),
    revoke: vi.fn(),
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [ManagerCodeController],
      providers: [
        { provide: ManagerCodeService, useValue: managerCodeService },
        { provide: APP_GUARD, useClass: AuthStubGuard },
        { provide: APP_PIPE, useClass: ZodValidationPipe },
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

  it('should be able to create manager code via POST /manager-codes', async () => {
    managerCodeService.create.mockResolvedValueOnce({
      id: '33333333-3333-4333-8333-333333333333',
      code: 'ABCDEFGHJK',
      status: 'ACTIVE',
      managerId: currentUser.sub,
      tenantId: currentUser.tenantId,
    })

    const response = await request(httpServer)
      .post('/manager-codes')
      .send({ isUnlimited: true })
      .expect(201)

    expect(response.body.code).toBe('ABCDEFGHJK')
    expect(managerCodeService.create).toHaveBeenCalledOnce()
  })

  it('should be able to list manager codes via GET /manager-codes', async () => {
    managerCodeService.list.mockResolvedValueOnce({
      codes: [
        {
          id: '33333333-3333-4333-8333-333333333333',
          code: 'ABCDEFGHJK',
          status: 'ACTIVE',
          managerId: currentUser.sub,
          tenantId: currentUser.tenantId,
        },
      ],
      total: 1,
    })

    const response = await request(httpServer).get('/manager-codes').expect(200)

    expect(response.headers['x-total-count']).toBe('1')
    expect(response.body).toHaveLength(1)
    expect(response.body[0].status).toBe('ACTIVE')
  })

  it('should be able to revoke manager code via PATCH /manager-codes/:id/revoke', async () => {
    managerCodeService.revoke.mockResolvedValueOnce({
      id: '33333333-3333-4333-8333-333333333333',
      code: 'ABCDEFGHJK',
      status: 'REVOKED',
      managerId: currentUser.sub,
      tenantId: currentUser.tenantId,
    })

    const response = await request(httpServer)
      .patch('/manager-codes/33333333-3333-4333-8333-333333333333/revoke')
      .send()
      .expect(200)

    expect(response.body.status).toBe('REVOKED')
    expect(managerCodeService.revoke).toHaveBeenCalledWith(
      '33333333-3333-4333-8333-333333333333',
      currentUser,
    )
  })

  it('should return 400 for invalid id on revoke route', async () => {
    await request(httpServer)
      .patch('/manager-codes/not-a-uuid/revoke')
      .send()
      .expect(400)

    expect(managerCodeService.revoke).not.toHaveBeenCalled()
  })
})
