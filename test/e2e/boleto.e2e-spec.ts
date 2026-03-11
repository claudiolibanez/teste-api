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

import { BoletoController } from '@/modules/boleto/boleto.controller'
import { BoletoService } from '@/modules/boleto/boleto.service'
import { PrismaService } from '@/modules/prisma/prisma.service'

@Injectable()
class AuthStubGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest()
    req.user = {
      sub: '11111111-1111-4111-8111-111111111111',
      scope: 'tenant',
      tenantId: '22222222-2222-4222-8222-222222222222',
      roles: ['CLIENT'],
      permissions: ['boletos:create', 'boletos:read', 'boletos:pay'],
    }
    return true
  }
}

describe('Boleto e2e', () => {
  let app: INestApplication
  let httpServer: any
  let boletoState: any[] = []

  const prismaService = {
    user: {
      findFirst: vi.fn(async () => ({
        id: '11111111-1111-4111-8111-111111111111',
        accountId: '33333333-3333-4333-8333-333333333333',
      })),
    },
    charge: {
      create: vi.fn(async ({ data }: { data: any }) => {
        const created = {
          id: '44444444-4444-4444-8444-444444444444',
          method: 'BANK_SLIP',
          amount: String(data.amount),
          currency: data.currency,
          status: 'ACTIVE',
          merchantReference: data.merchantReference ?? null,
          idempotencyKey: data.idempotencyKey ?? null,
          expiresAt: data.expiresAt ?? null,
          paidAt: null,
          canceledAt: null,
          accountId: data.accountId,
          tenantId: data.tenantId,
          createdAt: new Date('2026-03-08T00:00:00.000Z'),
        }
        boletoState.push(created)
        return created
      }),
      count: vi.fn(),
      findMany: vi.fn(),
      findFirst: vi.fn(),
      update: vi.fn(),
    },
    movement: {
      create: vi.fn(async () => ({ id: 'movement-1' })),
    },
    $transaction: vi.fn(async (arg: any) => {
      if (typeof arg === 'function') {
        return arg({
          charge: {
            findFirst: async ({ where }: { where: { id: string } }) =>
              boletoState.find((item) => item.id === where.id) ?? null,
            update: async () => {
              const current = boletoState[0]
              if (!current) return null
              const paid = {
                ...current,
                status: 'PAID',
                paidAt: new Date('2026-03-08T12:00:00.000Z'),
              }
              boletoState[0] = paid
              return paid
            },
          },
          movement: {
            create: async () => ({ id: 'movement-1' }),
          },
        })
      }

      const filtered = boletoState.filter(
        (item) =>
          item.accountId === '33333333-3333-4333-8333-333333333333' &&
          item.tenantId === '22222222-2222-4222-8222-222222222222' &&
          item.method === 'BANK_SLIP',
      )
      return [filtered.length, filtered]
    }),
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [BoletoController],
      providers: [
        BoletoService,
        { provide: PrismaService, useValue: prismaService },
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
    boletoState = []
  })

  afterAll(async () => {
    await app.close()
  })

  it('should create, list and pay boleto', async () => {
    const created = await request(httpServer)
      .post('/boletos')
      .send({ amount: 150.75, currency: 'BRL', merchantReference: 'order-123' })
      .expect(201)

    expect(created.body.method).toBe('BANK_SLIP')
    expect(created.body.status).toBe('ACTIVE')

    const listed = await request(httpServer).get('/boletos').expect(200)
    expect(listed.headers['x-total-count']).toBe('1')
    expect(listed.body).toHaveLength(1)

    const paid = await request(httpServer)
      .post('/boletos/44444444-4444-4444-8444-444444444444/pay')
      .send()
      .expect(200)

    expect(paid.body.status).toBe('PAID')
  })

  it('should return 404 when paying missing boleto', async () => {
    const response = await request(httpServer)
      .post('/boletos/77777777-7777-4777-8777-777777777777/pay')
      .send()
      .expect(404)

    expect(response.body.code).toBe('BOLETO_NOT_FOUND')
  })
})
