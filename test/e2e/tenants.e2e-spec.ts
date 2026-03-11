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
import { TenantsController } from '@/modules/tenants/tenants.controller'
import { TenantsService } from '@/modules/tenants/tenants.service'

const currentUser: UserPayload = {
  sub: '11111111-1111-4111-8111-111111111111',
  scope: 'platform',
  roles: ['ADMIN'],
  permissions: [
    'tenants:create',
    'tenants:read',
    'tenants:update',
    'tenants:delete',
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

describe('Tenants e2e', () => {
  let app: INestApplication
  let httpServer: ReturnType<INestApplication['getHttpServer']>

  const tenantsService = {
    create: vi.fn(),
    findAll: vi.fn(),
    findById: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [TenantsController],
      providers: [
        { provide: TenantsService, useValue: tenantsService },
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

  it('should create tenant via POST /tenants', async () => {
    tenantsService.create.mockResolvedValueOnce({
      id: '11111111-1111-4111-8111-111111111111',
      name: 'Tenant A',
      slug: 'tenant-a',
      status: 'ACTIVE',
    })

    const response = await request(httpServer)
      .post('/tenants')
      .send({ name: 'Tenant A', slug: 'tenant-a', status: 'ACTIVE' })
      .expect(201)

    expect(response.body.slug).toBe('tenant-a')
    expect(tenantsService.create).toHaveBeenCalledOnce()
  })

  it('should list tenants via GET /tenants', async () => {
    tenantsService.findAll.mockResolvedValueOnce({
      tenants: [
        {
          id: '11111111-1111-4111-8111-111111111111',
          name: 'Tenant A',
          slug: 'tenant-a',
          status: 'ACTIVE',
          primaryDomainId: null,
          createdAt: new Date('2026-03-10T00:00:00.000Z'),
          updatedAt: new Date('2026-03-10T00:00:00.000Z'),
          deletedAt: null,
        },
      ],
      total: 1,
    })

    const response = await request(httpServer).get('/tenants').expect(200)

    expect(response.headers['x-total-count']).toBe('1')
    expect(response.body).toHaveLength(1)
    expect(response.body[0].slug).toBe('tenant-a')
  })

  it('should return 400 for invalid tenant id on GET /tenants/:id', async () => {
    await request(httpServer).get('/tenants/not-uuid').expect(400)

    expect(tenantsService.findById).not.toHaveBeenCalled()
  })
})
