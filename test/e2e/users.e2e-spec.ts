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
import { UsersController } from '@/modules/users/users.controller'
import { UsersService } from '@/modules/users/users.service'

const currentUser: UserPayload = {
  sub: '11111111-1111-4111-8111-111111111111',
  scope: 'tenant',
  tenantId: '22222222-2222-4222-8222-222222222222',
  roles: ['ADMIN'],
  permissions: ['users:create', 'users:read', 'users:update', 'users:delete'],
}

@Injectable()
class AuthStubGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest()
    req.user = currentUser
    return true
  }
}

describe('Users e2e', () => {
  let app: INestApplication
  let httpServer: ReturnType<INestApplication['getHttpServer']>

  const usersService = {
    create: vi.fn(),
    findAll: vi.fn(),
    findById: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [
        { provide: UsersService, useValue: usersService },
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

  it('should create user via POST /users', async () => {
    usersService.create.mockResolvedValueOnce({
      id: '33333333-3333-4333-8333-333333333333',
      name: 'User Name',
      email: 'user@example.com',
      role: 'MANAGER',
      status: 'ACTIVE',
      isVerified: true,
      accountId: null,
      tenantId: currentUser.tenantId,
    })

    const response = await request(httpServer)
      .post('/users')
      .send({
        name: 'User Name',
        email: 'user@example.com',
        password: 'StrongPass#123',
        role: 'MANAGER',
        status: 'ACTIVE',
        isVerified: true,
      })
      .expect(201)

    expect(response.body.email).toBe('user@example.com')
    expect(usersService.create).toHaveBeenCalledOnce()
  })

  it('should list users via GET /users', async () => {
    usersService.findAll.mockResolvedValueOnce({
      users: [
        {
          id: '33333333-3333-4333-8333-333333333333',
          name: 'User Name',
          email: 'user@example.com',
          role: 'MANAGER',
          status: 'ACTIVE',
          isVerified: true,
          accountId: null,
          tenantId: currentUser.tenantId,
          createdAt: new Date('2026-03-10T00:00:00.000Z'),
          updatedAt: new Date('2026-03-10T00:00:00.000Z'),
        },
      ],
      total: 1,
    })

    const response = await request(httpServer).get('/users').expect(200)

    expect(response.headers['x-total-count']).toBe('1')
    expect(response.body).toHaveLength(1)
    expect(response.body[0].role).toBe('MANAGER')
  })

  it('should return 400 for invalid id on GET /users/:id', async () => {
    await request(httpServer).get('/users/not-uuid').expect(400)

    expect(usersService.findById).not.toHaveBeenCalled()
  })
})
