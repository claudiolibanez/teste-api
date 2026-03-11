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

import { PixKeysController } from '@/modules/pix-keys/pix-keys.controller'
import { PixKeysService } from '@/modules/pix-keys/pix-keys.service'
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

describe('PixKeys e2e', () => {
  let app: INestApplication
  let httpServer: any

  let pixKeysState: Array<{
    id: string
    type: 'EMAIL' | 'PHONE' | 'CPF' | 'CNPJ' | 'RANDOM'
    value: string
    status: 'ACTIVE' | 'INACTIVE' | 'BLOCKED' | 'PENDING'
    accountId: string
    tenantId: string
    createdAt: Date
    updatedAt: Date
  }> = []

  const prismaService = {
    account: {
      findFirst: vi.fn(async ({ where }: { where: { id: string } }) => {
        if (where.id === '33333333-3333-4333-8333-333333333333') {
          return {
            id: where.id,
            tenantId: '22222222-2222-4222-8222-222222222222',
          }
        }

        return null
      }),
    },
    pixKey: {
      create: vi.fn(
        async ({
          data,
        }: {
          data: {
            accountId: string
            type: 'EMAIL'
            value: string
            tenantId: string
          }
        }) => {
          const created = {
            id: '44444444-4444-4444-8444-444444444444',
            accountId: data.accountId,
            type: data.type,
            value: data.value,
            status: 'ACTIVE' as const,
            tenantId: data.tenantId,
            createdAt: new Date('2026-03-08T00:00:00.000Z'),
            updatedAt: new Date('2026-03-08T00:00:00.000Z'),
          }
          pixKeysState.push(created)
          return created
        },
      ),
      findMany: vi.fn(async ({ where }: { where: { tenantId: string } }) =>
        pixKeysState.filter((item) => item.tenantId === where.tenantId),
      ),
      deleteMany: vi.fn(
        async ({ where }: { where: { id: string; tenantId: string } }) => {
          const before = pixKeysState.length
          pixKeysState = pixKeysState.filter(
            (item) =>
              !(item.id === where.id && item.tenantId === where.tenantId),
          )

          return { count: before - pixKeysState.length }
        },
      ),
    },
  }

  const tenancyService = {
    getTenantId: vi
      .fn()
      .mockReturnValue('22222222-2222-4222-8222-222222222222'),
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [PixKeysController],
      providers: [
        PixKeysService,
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
    pixKeysState = []
  })

  afterAll(async () => {
    await app.close()
  })

  it('should create, list and delete pix key', async () => {
    const created = await request(httpServer)
      .post('/pix-keys')
      .send({
        accountId: '33333333-3333-4333-8333-333333333333',
        type: 'EMAIL',
        value: 'financeiro@empresa.com',
      })
      .expect(201)

    expect(created.body.id).toBe('44444444-4444-4444-8444-444444444444')
    expect(created.body.status).toBe('ACTIVE')

    const list = await request(httpServer).get('/pix-keys').expect(200)

    expect(list.body).toHaveLength(1)
    expect(list.body[0].value).toBe('financeiro@empresa.com')

    await request(httpServer)
      .delete('/pix-keys/44444444-4444-4444-8444-444444444444')
      .expect(204)

    const emptyList = await request(httpServer).get('/pix-keys').expect(200)
    expect(emptyList.body).toHaveLength(0)
  })

  it('should return 404 when account is not found on create', async () => {
    const response = await request(httpServer)
      .post('/pix-keys')
      .send({
        accountId: '77777777-7777-4777-8777-777777777777',
        type: 'EMAIL',
        value: 'naoexiste@empresa.com',
      })
      .expect(404)

    expect(response.body.code).toBe('ACCOUNT_NOT_FOUND')
  })
})
