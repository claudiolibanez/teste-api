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

import { PricingEngineService } from '@/modules/pricing-engine/pricing-engine.service'
import { PrismaService } from '@/modules/prisma/prisma.service'
import { SimulatorController } from '@/modules/simulator/simulator.controller'
import { SimulatorService } from '@/modules/simulator/simulator.service'

@Injectable()
class AuthStubGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest()
    req.user = {
      sub: '11111111-1111-4111-8111-111111111111',
      scope: 'tenant',
      tenantId: '22222222-2222-4222-8222-222222222222',
      roles: ['CLIENT'],
      permissions: ['simulator:read'],
    }
    return true
  }
}

describe('Simulator e2e', () => {
  let app: INestApplication
  let httpServer: any

  const prismaService = {
    user: {
      findFirst: vi.fn(async () => ({
        id: '11111111-1111-4111-8111-111111111111',
        accountId: '33333333-3333-4333-8333-333333333333',
      })),
    },
  }

  const pricingEngineService = {
    calculate: vi.fn(async ({ method }: { method: string }) => {
      if (method === 'INTRALEDGER') {
        return {
          grossAmount: '100.00',
          feeAmount: '1.00',
          commissionAmount: '5.00',
          netAmount: '94.00',
          platformFeeAmount: '1.00',
          managerFeeAmount: '0.00',
          platformOnManagerFeeAmount: '0.00',
          partnerCommissionAmount: '5.00',
          partnerCommissionCurrency: 'BRL',
          feeBreakdown: {
            currency: 'BRL',
            feePolicies: [],
            commissionPolicies: [],
          },
        }
      }

      return {
        grossAmount: '100.00',
        feeAmount: '2.00',
        commissionAmount: '1.00',
        netAmount: '97.00',
        platformFeeAmount: '2.00',
        managerFeeAmount: '0.00',
        platformOnManagerFeeAmount: '0.00',
        partnerCommissionAmount: '1.00',
        partnerCommissionCurrency: 'BRL',
        feeBreakdown: {
          currency: 'BRL',
          feePolicies: [],
          commissionPolicies: [],
        },
      }
    }),
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [SimulatorController],
      providers: [
        SimulatorService,
        { provide: PrismaService, useValue: prismaService },
        { provide: PricingEngineService, useValue: pricingEngineService },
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

  it('should return fees simulation', async () => {
    const response = await request(httpServer)
      .get('/simulator/fees')
      .query({ method: 'PIX', amount: 100, currency: 'BRL' })
      .expect(200)

    expect(response.body.method).toBe('PIX')
    expect(response.body.feeAmount).toBe(2)
  })

  it('should return commissions simulation for TEV using INTRALEDGER mapping', async () => {
    const response = await request(httpServer)
      .get('/simulator/commissions')
      .query({ method: 'TEV', amount: 100, currency: 'BRL' })
      .expect(200)

    expect(response.body.method).toBe('TEV')
    expect(response.body.commissionAmount).toBe(5)
    expect(pricingEngineService.calculate).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'INTRALEDGER',
      }),
    )
  })

  it('should return quote simulation', async () => {
    const response = await request(httpServer)
      .get('/simulator/quote')
      .query({ method: 'TED', amount: 100, currency: 'BRL' })
      .expect(200)

    expect(response.body.method).toBe('TED')
    expect(response.body.grossAmount).toBe(100)
    expect(response.body.feeAmount).toBe(2)
    expect(response.body.commissionAmount).toBe(1)
    expect(response.body.netAmount).toBe(97)
  })
})
