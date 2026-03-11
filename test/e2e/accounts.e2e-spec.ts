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

import { AccountsController } from '@/modules/accounts/accounts.controller'
import { AccountsService } from '@/modules/accounts/accounts.service'
import { CacheService } from '@/modules/cache/cache.service'
import { EnvService } from '@/modules/env/env.service'
import { LoggerService } from '@/modules/logger/logger.service'
import { MessageBrokerService } from '@/modules/message-broker/message-broker.service'
import { PrismaService } from '@/modules/prisma/prisma.service'
import { TenancyService } from '@/modules/tenancy/tenancy.service'

@Injectable()
class AuthStubGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest()
    req.user = {
      sub: '11111111-1111-4111-8111-111111111111',
      scope: 'platform',
      roles: ['ADMIN'],
      permissions: [
        'accounts:read',
        'accounts:update',
        'accounts:approve',
        'accounts:delete',
      ],
    }
    return true
  }
}

describe('Accounts e2e', () => {
  let app: INestApplication
  let httpServer: any

  const prismaService = {
    account: {
      findFirst: vi.fn(),
      update: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
    },
    $transaction: vi.fn(),
  }

  const tenancyService = {
    getTenantId: vi.fn(),
    getContext: vi.fn(),
  }

  const envService = {
    get: vi.fn().mockReturnValue(60),
  }

  const cacheService = {
    getJson: vi.fn(),
    setJson: vi.fn(),
    deleteByPrefix: vi.fn().mockResolvedValue(undefined),
  }

  const messageBrokerService = {
    publish: vi.fn().mockResolvedValue(undefined),
  }

  const logger = {
    warn: vi.fn(),
    log: vi.fn(),
    debug: vi.fn(),
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [AccountsController],
      providers: [
        AccountsService,
        { provide: PrismaService, useValue: prismaService },
        { provide: TenancyService, useValue: tenancyService },
        { provide: EnvService, useValue: envService },
        { provide: CacheService, useValue: cacheService },
        { provide: MessageBrokerService, useValue: messageBrokerService },
        { provide: LoggerService, useValue: logger },
        { provide: APP_GUARD, useClass: AuthStubGuard },
      ],
    }).compile()

    app = moduleRef.createNestApplication()
    await app.init()
    httpServer = app.getHttpServer()
  })

  beforeEach(() => {
    vi.clearAllMocks()
    cacheService.getJson.mockResolvedValue(null)
  })

  afterAll(async () => {
    await app.close()
  })

  it('should be able to list accounts via GET /accounts', async () => {
    prismaService.$transaction.mockResolvedValueOnce([
      1,
      [
        {
          id: '22222222-2222-4222-8222-222222222222',
          name: 'Conta A',
          document: '12345678901',
          personType: 'COMPANY',
          status: 'ACTIVE',
          onboardingStatus: 'APPROVED',
          kind: 'STANDARD',
          accountNumber: '1234',
          contactEmail: 'a@example.com',
          phoneNumber: '11999999999',
          tenantId: '33333333-3333-4333-8333-333333333333',
          createdAt: new Date('2026-01-01T00:00:00.000Z'),
          updatedAt: new Date('2026-01-02T00:00:00.000Z'),
        },
      ],
    ])

    const response = await request(httpServer).get('/accounts').expect(200)

    expect(response.headers['x-total-count']).toBe('1')
    expect(response.body).toHaveLength(1)
    expect(response.body[0].id).toBe('22222222-2222-4222-8222-222222222222')
  })

  it('should be able to get account by id via GET /accounts/:id', async () => {
    cacheService.getJson.mockResolvedValueOnce({
      id: '22222222-2222-4222-8222-222222222222',
      status: 'ACTIVE',
    })

    const response = await request(httpServer)
      .get('/accounts/22222222-2222-4222-8222-222222222222')
      .expect(200)

    expect(response.body.id).toBe('22222222-2222-4222-8222-222222222222')
    expect(response.body.status).toBe('ACTIVE')
  })

  it('should be able to assign partnership to an account via PATCH /accounts/:id', async () => {
    prismaService.account.findFirst.mockResolvedValueOnce({
      id: '22222222-2222-4222-8222-222222222222',
      tenantId: '33333333-3333-4333-8333-333333333333',
      accountNumber: '1234',
    })

    prismaService.account.update.mockResolvedValueOnce({
      id: '22222222-2222-4222-8222-222222222222',
      name: 'Conta Parceira',
      document: '12345678901',
      personType: 'COMPANY',
      status: 'ACTIVE',
      onboardingStatus: 'APPROVED',
      kind: 'PARTNER',
      accountNumber: '1234',
      contactEmail: 'partner@example.com',
      phoneNumber: '11999999999',
      tenantId: '33333333-3333-4333-8333-333333333333',
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-02T00:00:00.000Z'),
    })

    const response = await request(httpServer)
      .patch('/accounts/22222222-2222-4222-8222-222222222222')
      .send({ kind: 'PARTNER' })
      .expect(200)

    expect(response.body.kind).toBe('PARTNER')
  })

  it('should be able to approve account via PATCH /accounts/:id/approve', async () => {
    prismaService.account.findFirst.mockResolvedValueOnce({
      id: '44444444-4444-4444-8444-444444444444',
      tenantId: '33333333-3333-4333-8333-333333333333',
      status: 'SUSPENDED',
      onboardingStatus: 'PENDING_APPROVAL',
    })

    prismaService.account.update.mockResolvedValueOnce({
      id: '44444444-4444-4444-8444-444444444444',
      tenantId: '33333333-3333-4333-8333-333333333333',
      status: 'ACTIVE',
      onboardingStatus: 'APPROVED',
      updatedAt: new Date('2026-01-02T00:00:00.000Z'),
    })

    const response = await request(httpServer)
      .patch('/accounts/44444444-4444-4444-8444-444444444444/approve')
      .send()
      .expect(200)

    expect(response.body.status).toBe('ACTIVE')
    expect(response.body.onboardingStatus).toBe('APPROVED')
  })

  it('should be able to reject account via PATCH /accounts/:id/reject', async () => {
    prismaService.account.findFirst.mockResolvedValueOnce({
      id: '55555555-5555-4555-8555-555555555555',
      tenantId: '33333333-3333-4333-8333-333333333333',
      status: 'SUSPENDED',
      onboardingStatus: 'PENDING_APPROVAL',
    })

    prismaService.account.update.mockResolvedValueOnce({
      id: '55555555-5555-4555-8555-555555555555',
      tenantId: '33333333-3333-4333-8333-333333333333',
      status: 'INACTIVE',
      onboardingStatus: 'REJECTED',
      updatedAt: new Date('2026-01-02T00:00:00.000Z'),
    })

    const response = await request(httpServer)
      .patch('/accounts/55555555-5555-4555-8555-555555555555/reject')
      .send({ reason: 'Documentação inválida' })
      .expect(200)

    expect(response.body.status).toBe('INACTIVE')
    expect(response.body.onboardingStatus).toBe('REJECTED')
  })

  it('should be able to block account via PATCH /accounts/:id/block', async () => {
    prismaService.account.findFirst.mockResolvedValueOnce({
      id: '66666666-6666-4666-8666-666666666666',
      tenantId: '33333333-3333-4333-8333-333333333333',
      accountNumber: '7777',
      status: 'ACTIVE',
      onboardingStatus: 'APPROVED',
      kind: 'STANDARD',
    })

    prismaService.account.update.mockResolvedValueOnce({
      id: '66666666-6666-4666-8666-666666666666',
      name: 'Conta Bloqueada',
      document: '10987654321',
      personType: 'COMPANY',
      status: 'BLOCKED',
      onboardingStatus: 'APPROVED',
      kind: 'STANDARD',
      accountNumber: '7777',
      contactEmail: 'blocked@example.com',
      phoneNumber: '11888888888',
      tenantId: '33333333-3333-4333-8333-333333333333',
      createdAt: new Date('2026-01-03T00:00:00.000Z'),
      updatedAt: new Date('2026-01-04T00:00:00.000Z'),
    })

    const response = await request(httpServer)
      .patch('/accounts/66666666-6666-4666-8666-666666666666/block')
      .send()
      .expect(200)

    expect(response.body.status).toBe('BLOCKED')
  })

  it('should return 409 when trying to block a non-active account', async () => {
    prismaService.account.findFirst.mockResolvedValueOnce({
      id: '77777777-7777-4777-8777-777777777777',
      tenantId: '33333333-3333-4333-8333-333333333333',
      accountNumber: '1111',
      status: 'INACTIVE',
      onboardingStatus: 'PENDING_APPROVAL',
      kind: 'STANDARD',
    })

    const response = await request(httpServer)
      .patch('/accounts/77777777-7777-4777-8777-777777777777/block')
      .send()
      .expect(409)

    expect(response.body.code).toBe('ACCOUNT_NOT_BLOCKABLE')
  })

  it('should return 404 when trying to block a non-existing account', async () => {
    prismaService.account.findFirst.mockResolvedValueOnce(null)

    const response = await request(httpServer)
      .patch('/accounts/88888888-8888-4888-8888-888888888888/block')
      .send()
      .expect(404)

    expect(response.body.code).toBe('ACCOUNT_NOT_FOUND')
  })
})
