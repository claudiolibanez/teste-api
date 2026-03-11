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

import { MovementsController } from '@/modules/movements/movements.controller'
import { MovementsService } from '@/modules/movements/movements.service'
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
      permissions: ['movements:read'],
    }
    return true
  }
}

describe('Movements e2e', () => {
  let app: INestApplication
  let httpServer: any

  const prismaService = {
    user: {
      findFirst: vi.fn(),
    },
    movement: {
      count: vi.fn(),
      findMany: vi.fn(),
    },
    $transaction: vi.fn(),
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [MovementsController],
      providers: [
        MovementsService,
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
  })

  afterAll(async () => {
    await app.close()
  })

  it('should list only movements from authenticated user account', async () => {
    prismaService.user.findFirst.mockResolvedValueOnce({
      id: '11111111-1111-4111-8111-111111111111',
      accountId: '33333333-3333-4333-8333-333333333333',
    })
    prismaService.$transaction.mockResolvedValueOnce([
      1,
      [
        {
          id: '44444444-4444-4444-8444-444444444444',
          type: 'IN',
          method: 'PIX',
          amount: '120.5',
          feeAmount: '2',
          netAmount: '118.5',
          currency: 'BRL',
          status: 'SETTLED',
          occurredAt: new Date('2026-03-08T00:00:00.000Z'),
          chargeId: null,
          idempotencyKey: 'idem-123',
          createdAt: new Date('2026-03-08T00:00:00.000Z'),
        },
      ],
    ])

    const response = await request(httpServer)
      .get('/movements')
      .query({ page: 1, limit: 20, status: 'SETTLED' })
      .expect(200)

    expect(response.headers['x-total-count']).toBe('1')
    expect(response.body).toHaveLength(1)
    expect(response.body[0].amount).toBe(120.5)
    expect(prismaService.user.findFirst).toHaveBeenCalledWith({
      where: {
        id: '11111111-1111-4111-8111-111111111111',
        tenantId: '22222222-2222-4222-8222-222222222222',
        deletedAt: null,
      },
      select: {
        id: true,
        accountId: true,
      },
    })
  })

  it('should return 404 when authenticated user has no account', async () => {
    prismaService.user.findFirst.mockResolvedValueOnce({
      id: '11111111-1111-4111-8111-111111111111',
      accountId: null,
    })

    const response = await request(httpServer).get('/movements').expect(404)

    expect(response.body.code).toBe('USER_ACCOUNT_NOT_FOUND')
  })
})
