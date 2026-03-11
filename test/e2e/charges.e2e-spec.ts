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

import { ChargesController } from '@/modules/charges/charges.controller'
import { ChargesService } from '@/modules/charges/charges.service'
import { PrismaService } from '@/modules/prisma/prisma.service'
import { TenancyService } from '@/modules/tenancy/tenancy.service'

@Injectable()
class AuthStubGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest()
    req.user = {
      sub: '11111111-1111-4111-8111-111111111111',
      scope: 'tenant',
      tenantId: '22222222-2222-4222-8222-222222222222',
      roles: ['ADMIN'],
    }
    return true
  }
}

describe('Charges e2e', () => {
  let app: INestApplication
  let httpServer: any

  let hasActivePixKey = true
  let chargeState: {
    id: string
    method: 'PIX'
    amount: string
    currency: string
    status: string
    accountId: string
    tenantId: string
    idempotencyKey: string | null
    merchantReference: string | null
    expiresAt: Date | null
    pixEmv: string | null
    createdAt: Date
    paidAt: Date | null
    canceledAt: Date | null
  } | null = null

  const prismaService = {
    account: {
      findFirst: vi.fn(async ({ where }: { where: { id: string } }) => {
        if (where.id === '33333333-3333-4333-8333-333333333333') {
          return {
            id: '33333333-3333-4333-8333-333333333333',
            tenantId: '22222222-2222-4222-8222-222222222222',
          }
        }

        return null
      }),
    },
    pixKey: {
      findFirst: vi.fn(async () => {
        if (!hasActivePixKey) {
          return null
        }

        return { id: '44444444-4444-4444-8444-444444444444' }
      }),
    },
    charge: {
      create: vi.fn(
        async ({
          data,
        }: {
          data: {
            amount: number
            currency: string
            accountId: string
            tenantId: string
            merchantReference?: string | null
            idempotencyKey?: string | null
          }
        }) => {
          chargeState = {
            id: '55555555-5555-4555-8555-555555555555',
            method: 'PIX',
            amount: data.amount.toString(),
            currency: data.currency,
            status: 'ACTIVE',
            accountId: data.accountId,
            tenantId: data.tenantId,
            merchantReference: data.merchantReference ?? null,
            idempotencyKey: data.idempotencyKey ?? null,
            expiresAt: null,
            pixEmv: null,
            createdAt: new Date('2026-03-08T00:00:00.000Z'),
            paidAt: null,
            canceledAt: null,
          }

          return chargeState
        },
      ),
      findFirst: vi.fn(async ({ where }: { where: { id: string } }) => {
        if (!chargeState || where.id !== chargeState.id) {
          return null
        }

        return chargeState
      }),
    },
  }

  const tenancyService = {
    getTenantId: vi
      .fn()
      .mockReturnValue('22222222-2222-4222-8222-222222222222'),
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [ChargesController],
      providers: [
        ChargesService,
        { provide: PrismaService, useValue: prismaService },
        { provide: TenancyService, useValue: tenancyService },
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
    hasActivePixKey = true
    chargeState = null
  })

  afterAll(async () => {
    await app.close()
  })

  it('should create and fetch pix charge', async () => {
    const created = await request(httpServer)
      .post('/charges/pix')
      .send({
        accountId: '33333333-3333-4333-8333-333333333333',
        amount: 120.5,
        currency: 'BRL',
        merchantReference: 'order-123',
        idempotencyKey: 'idem-123',
      })
      .expect(201)

    expect(created.body.id).toBe('55555555-5555-4555-8555-555555555555')
    expect(created.body.method).toBe('PIX')
    expect(created.body.amount).toBe(120.5)

    const fetched = await request(httpServer)
      .get('/charges/pix/55555555-5555-4555-8555-555555555555')
      .expect(200)

    expect(fetched.body.id).toBe('55555555-5555-4555-8555-555555555555')
    expect(fetched.body.method).toBe('PIX')
    expect(fetched.body.amount).toBe(120.5)
  })

  it('should return 409 when account has no active pix key', async () => {
    hasActivePixKey = false

    const response = await request(httpServer)
      .post('/charges/pix')
      .send({
        accountId: '33333333-3333-4333-8333-333333333333',
        amount: 90,
        currency: 'BRL',
      })
      .expect(409)

    expect(response.body.code).toBe('PIX_KEY_REQUIRED')
  })
})
