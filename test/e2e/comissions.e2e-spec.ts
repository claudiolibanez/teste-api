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
import { ComissionsController } from '@/modules/comissions/comissions.controller'
import { ComissionsService } from '@/modules/comissions/comissions.service'

const currentUser: UserPayload = {
  sub: '11111111-1111-4111-8111-111111111111',
  scope: 'platform',
  roles: ['ADMIN'],
  permissions: [
    'comissions:global-manage',
    'comissions:read',
    'comissions:manage',
    'comissions:approve',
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

describe('Comissions e2e', () => {
  let app: INestApplication
  let httpServer: ReturnType<INestApplication['getHttpServer']>

  const comissionsService = {
    createPlan: vi.fn(),
    listPolicies: vi.fn(),
    getPolicyById: vi.fn(),
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [ComissionsController],
      providers: [
        { provide: ComissionsService, useValue: comissionsService },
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

  it('should create comission plan via POST /comissions/plans', async () => {
    comissionsService.createPlan.mockResolvedValueOnce({
      id: '33333333-3333-4333-8333-333333333333',
      name: 'Plano Comissão Padrão',
      tenantId: '22222222-2222-4222-8222-222222222222',
      active: true,
    })

    const response = await request(httpServer)
      .post('/comissions/plans')
      .send({
        tenantId: '22222222-2222-4222-8222-222222222222',
        name: 'Plano Comissão Padrão',
      })
      .expect(201)

    expect(response.body.name).toBe('Plano Comissão Padrão')
    expect(comissionsService.createPlan).toHaveBeenCalledOnce()
  })

  it('should list comission policies and set x-total-count header via GET /comissions/policies', async () => {
    comissionsService.listPolicies.mockResolvedValueOnce({
      policies: [
        {
          id: '33333333-3333-4333-8333-333333333333',
          method: 'PIX',
          appliesTo: 'OUT',
          base: 'FEE',
          currency: 'BRL',
          active: true,
        },
      ],
      total: 1,
    })

    const response = await request(httpServer)
      .get('/comissions/policies')
      .expect(200)

    expect(response.headers['x-total-count']).toBe('1')
    expect(response.body).toHaveLength(1)
    expect(response.body[0].base).toBe('FEE')
  })

  it('should return 400 for invalid policy id on GET /comissions/policies/:id', async () => {
    await request(httpServer).get('/comissions/policies/not-uuid').expect(400)

    expect(comissionsService.getPolicyById).not.toHaveBeenCalled()
  })
})
