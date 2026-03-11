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

import { HasherService } from '@/modules/hasher/hasher.service'
import { ManagersController } from '@/modules/managers/managers.controller'
import { ManagersService } from '@/modules/managers/managers.service'
import { PrismaService } from '@/modules/prisma/prisma.service'

let currentUser: any = null

@Injectable()
class AuthStubGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest()
    req.user = currentUser
    return true
  }
}

describe('Managers e2e', () => {
  let app: INestApplication
  let httpServer: any

  const prismaService = {
    user: {
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      count: vi.fn(),
      findMany: vi.fn(),
    },
    $transaction: vi.fn(),
  }

  const hasherService = {
    hash: vi.fn(async (value: string) => `hashed-${value}`),
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [ManagersController],
      providers: [
        ManagersService,
        { provide: PrismaService, useValue: prismaService },
        { provide: HasherService, useValue: hasherService },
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

  it('should list managers for platform admin with tenant filter', async () => {
    currentUser = {
      sub: '11111111-1111-4111-8111-111111111111',
      scope: 'platform',
      roles: ['ADMIN'],
      permissions: ['managers:read'],
    }

    prismaService.$transaction.mockResolvedValueOnce([
      1,
      [
        {
          id: '33333333-3333-4333-8333-333333333333',
          name: 'Manager Platform',
          email: 'manager@tenant.com',
          role: 'MANAGER',
          status: 'ACTIVE',
          isVerified: true,
          tenantId: '22222222-2222-4222-8222-222222222222',
          createdAt: new Date('2026-03-08T00:00:00.000Z'),
          updatedAt: new Date('2026-03-08T00:00:00.000Z'),
        },
      ],
    ])

    const response = await request(httpServer)
      .get('/managers')
      .query({ tenantId: '22222222-2222-4222-8222-222222222222' })
      .expect(200)

    expect(response.headers['x-total-count']).toBe('1')
    expect(response.body).toHaveLength(1)
    expect(response.body[0].role).toBe('MANAGER')
  })

  it('should create, update, block and unblock manager for tenant admin', async () => {
    currentUser = {
      sub: '11111111-1111-4111-8111-111111111111',
      scope: 'tenant',
      tenantId: '22222222-2222-4222-8222-222222222222',
      roles: ['ADMIN'],
      permissions: [
        'managers:create',
        'managers:update',
        'managers:block',
        'managers:unblock',
      ],
    }

    prismaService.user.findFirst.mockResolvedValueOnce(null)
    prismaService.user.create.mockResolvedValueOnce({
      id: '33333333-3333-4333-8333-333333333333',
      name: 'Manager A',
      email: 'manager-a@tenant.com',
      role: 'MANAGER',
      status: 'ACTIVE',
      isVerified: false,
      tenantId: '22222222-2222-4222-8222-222222222222',
      createdAt: new Date('2026-03-08T00:00:00.000Z'),
      updatedAt: new Date('2026-03-08T00:00:00.000Z'),
    })

    const created = await request(httpServer)
      .post('/managers')
      .send({
        name: 'Manager A',
        email: 'manager-a@tenant.com',
        password: 'StrongPass#123',
      })
      .expect(201)

    expect(created.body.role).toBe('MANAGER')

    prismaService.user.findFirst.mockResolvedValueOnce({
      id: '33333333-3333-4333-8333-333333333333',
      role: 'MANAGER',
      email: 'manager-a@tenant.com',
      tenantId: '22222222-2222-4222-8222-222222222222',
    })
    prismaService.user.update.mockResolvedValueOnce({
      id: '33333333-3333-4333-8333-333333333333',
      name: 'Manager Updated',
      email: 'manager-a@tenant.com',
      role: 'MANAGER',
      status: 'ACTIVE',
      isVerified: false,
      tenantId: '22222222-2222-4222-8222-222222222222',
      createdAt: new Date('2026-03-08T00:00:00.000Z'),
      updatedAt: new Date('2026-03-08T00:00:00.000Z'),
    })

    const updated = await request(httpServer)
      .patch('/managers/33333333-3333-4333-8333-333333333333')
      .send({ name: 'Manager Updated' })
      .expect(200)

    expect(updated.body.name).toBe('Manager Updated')

    prismaService.user.findFirst.mockResolvedValueOnce({
      id: '33333333-3333-4333-8333-333333333333',
      role: 'MANAGER',
      email: 'manager-a@tenant.com',
      tenantId: '22222222-2222-4222-8222-222222222222',
    })
    prismaService.user.update.mockResolvedValueOnce({
      id: '33333333-3333-4333-8333-333333333333',
      name: 'Manager Updated',
      email: 'manager-a@tenant.com',
      role: 'MANAGER',
      status: 'INACTIVE',
      isVerified: false,
      tenantId: '22222222-2222-4222-8222-222222222222',
      createdAt: new Date('2026-03-08T00:00:00.000Z'),
      updatedAt: new Date('2026-03-08T00:00:00.000Z'),
    })

    const blocked = await request(httpServer)
      .patch('/managers/33333333-3333-4333-8333-333333333333/block')
      .send()
      .expect(200)

    expect(blocked.body.status).toBe('INACTIVE')

    prismaService.user.findFirst.mockResolvedValueOnce({
      id: '33333333-3333-4333-8333-333333333333',
      role: 'MANAGER',
      email: 'manager-a@tenant.com',
      tenantId: '22222222-2222-4222-8222-222222222222',
    })
    prismaService.user.update.mockResolvedValueOnce({
      id: '33333333-3333-4333-8333-333333333333',
      name: 'Manager Updated',
      email: 'manager-a@tenant.com',
      role: 'MANAGER',
      status: 'ACTIVE',
      isVerified: false,
      tenantId: '22222222-2222-4222-8222-222222222222',
      createdAt: new Date('2026-03-08T00:00:00.000Z'),
      updatedAt: new Date('2026-03-08T00:00:00.000Z'),
    })

    const unblocked = await request(httpServer)
      .patch('/managers/33333333-3333-4333-8333-333333333333/unblock')
      .send()
      .expect(200)

    expect(unblocked.body.status).toBe('ACTIVE')
  })

  it('should return 403 when tenant admin tries to create manager in another tenant', async () => {
    currentUser = {
      sub: '11111111-1111-4111-8111-111111111111',
      scope: 'tenant',
      tenantId: '22222222-2222-4222-8222-222222222222',
      roles: ['ADMIN'],
      permissions: ['managers:create'],
    }

    const response = await request(httpServer)
      .post('/managers')
      .send({
        name: 'Manager B',
        email: 'manager-b@tenant.com',
        password: 'StrongPass#123',
        tenantId: '99999999-9999-4999-8999-999999999999',
      })
      .expect(403)

    expect(response.body.code).toBe('CANNOT_MANAGE_OTHER_TENANT')
  })
})
