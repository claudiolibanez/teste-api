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

import { PrismaService } from '@/modules/prisma/prisma.service'
import { TenancyService } from '@/modules/tenancy/tenancy.service'
import { WalletsModule } from '@/modules/wallets/wallets.module'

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

describe('Wallets e2e', () => {
  let app: INestApplication
  let httpServer: any

  let walletState: {
    accountId: string
    currency: string
    kind: string
    balance: number
    blockedBalance: number
    tenantId: string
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
    wallet: {
      findUnique: vi.fn(async () => {
        return walletState
      }),
      create: vi.fn(async ({ data }: { data: typeof walletState }) => {
        walletState = {
          accountId: data?.accountId ?? '',
          currency: data?.currency ?? 'BRL',
          kind: data?.kind ?? 'DEFAULT',
          balance: Number(data?.balance ?? 0),
          blockedBalance: Number(data?.blockedBalance ?? 0),
          tenantId: data?.tenantId ?? '',
        }

        return walletState
      }),
      update: vi.fn(
        async ({
          data,
        }: {
          data: { balance?: number; blockedBalance?: number }
        }) => {
          if (!walletState) {
            throw new Error('wallet not initialized')
          }

          walletState = {
            ...walletState,
            ...(data.balance !== undefined ? { balance: data.balance } : {}),
            ...(data.blockedBalance !== undefined
              ? { blockedBalance: data.blockedBalance }
              : {}),
          }

          return walletState
        },
      ),
    },
  }

  const tenancyService = {
    getTenantId: vi
      .fn()
      .mockReturnValue('22222222-2222-4222-8222-222222222222'),
    decideScope: vi.fn().mockReturnValue({ scope: 'platform' }),
    resolveTenantBySlug: vi.fn(),
    assertTenantSubdomain: vi.fn(),
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [WalletsModule],
      providers: [
        { provide: APP_GUARD, useClass: AuthStubGuard },
        { provide: APP_PIPE, useClass: ZodValidationPipe },
      ],
    })
      .overrideProvider(PrismaService)
      .useValue(prismaService)
      .overrideProvider(TenancyService)
      .useValue(tenancyService)
      .compile()

    app = moduleRef.createNestApplication()
    await app.init()
    httpServer = app.getHttpServer()
  })

  beforeEach(() => {
    vi.clearAllMocks()
    walletState = null
  })

  afterAll(async () => {
    await app.close()
  })

  it('should execute add, block, get, unblock and reset flow', async () => {
    const accountId = '33333333-3333-4333-8333-333333333333'

    const added = await request(httpServer)
      .post(`/wallets/${accountId}/add-balance`)
      .send({ amount: 200 })
      .expect(201)

    expect(added.body.balance).toBe(200)
    expect(added.body.blockedBalance).toBe(0)
    expect(added.body.availableBalance).toBe(200)

    const blocked = await request(httpServer)
      .post(`/wallets/${accountId}/block-balance`)
      .send({ amount: 80 })
      .expect(201)

    expect(blocked.body.balance).toBe(200)
    expect(blocked.body.blockedBalance).toBe(80)
    expect(blocked.body.availableBalance).toBe(120)

    const balance = await request(httpServer)
      .get(`/wallets/${accountId}/balance`)
      .expect(200)

    expect(balance.body.balance).toBe(200)
    expect(balance.body.blockedBalance).toBe(80)
    expect(balance.body.availableBalance).toBe(120)

    const unblocked = await request(httpServer)
      .post(`/wallets/${accountId}/unblock-balance`)
      .send({ amount: 30 })
      .expect(201)

    expect(unblocked.body.balance).toBe(200)
    expect(unblocked.body.blockedBalance).toBe(50)
    expect(unblocked.body.availableBalance).toBe(150)

    const reset = await request(httpServer)
      .post(`/wallets/${accountId}/reset-balance`)
      .send()
      .expect(201)

    expect(reset.body.balance).toBe(0)
    expect(reset.body.blockedBalance).toBe(0)
    expect(reset.body.availableBalance).toBe(0)
  })

  it('should reject invalid amount payload', async () => {
    await request(httpServer)
      .post('/wallets/33333333-3333-4333-8333-333333333333/add-balance')
      .send({ amount: -1 })
      .expect(400)
  })

  it('should reject block when available balance is insufficient', async () => {
    await request(httpServer)
      .post('/wallets/33333333-3333-4333-8333-333333333333/block-balance')
      .send({ amount: 10 })
      .expect(409)
  })
})
