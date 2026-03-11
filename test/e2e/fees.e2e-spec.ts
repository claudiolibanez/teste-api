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
import { FeesController } from '@/modules/fees/fees.controller'
import { FeesService } from '@/modules/fees/fees.service'

const currentUser: UserPayload = {
  sub: '11111111-1111-4111-8111-111111111111',
  scope: 'platform',
  roles: ['ADMIN'],
  permissions: [
    'fees:global-manage',
    'fees:read',
    'fees:manage',
    'fees:approve',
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

describe('Fees e2e', () => {
  let app: INestApplication
  let httpServer: ReturnType<INestApplication['getHttpServer']>

  const feesService = {
    createPlan: vi.fn(),
    listPolicies: vi.fn(),
    getPolicyById: vi.fn(),
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [FeesController],
      providers: [
        { provide: FeesService, useValue: feesService },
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

  it('should create fee plan via POST /fees/plans', async () => {
    feesService.createPlan.mockResolvedValueOnce({
      id: '33333333-3333-4333-8333-333333333333',
      name: 'Plano Padrão',
      tenantId: '22222222-2222-4222-8222-222222222222',
      active: true,
    })

    const response = await request(httpServer)
      .post('/fees/plans')
      .send({
        tenantId: '22222222-2222-4222-8222-222222222222',
        name: 'Plano Padrão',
      })
      .expect(201)

    expect(response.body.name).toBe('Plano Padrão')
    expect(feesService.createPlan).toHaveBeenCalledOnce()
  })

  it('should list fee policies and set x-total-count header via GET /fees/policies', async () => {
    feesService.listPolicies.mockResolvedValueOnce({
      policies: [
        {
          id: '33333333-3333-4333-8333-333333333333',
          method: 'PIX',
          appliesTo: 'IN',
          currency: 'BRL',
          active: true,
        },
      ],
      total: 1,
    })

    const response = await request(httpServer).get('/fees/policies').expect(200)

    expect(response.headers['x-total-count']).toBe('1')
    expect(response.body).toHaveLength(1)
    expect(response.body[0].method).toBe('PIX')
  })

  it('should return 400 for invalid policy id on GET /fees/policies/:id', async () => {
    await request(httpServer).get('/fees/policies/not-uuid').expect(400)

    expect(feesService.getPolicyById).not.toHaveBeenCalled()
  })
})
