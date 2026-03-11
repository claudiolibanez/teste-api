import { beforeEach, describe, expect, it, vi } from 'vitest'

import { AppHttpException } from '@/common/errors/app-http.exception'
import type { UserPayload } from '@/modules/auth/strategies/jwt.strategy'
import type { SimulatorInput } from '@/modules/simulator/schemas/simulator.schema'
import { SimulatorService } from '@/modules/simulator/simulator.service'

describe('SimulatorService', () => {
  let service: SimulatorService

  const prismaService = {
    user: {
      findFirst: vi.fn(),
    },
  }

  const pricingEngineService = {
    calculate: vi.fn(),
  }

  const actor: UserPayload = {
    sub: '11111111-1111-4111-8111-111111111111',
    scope: 'tenant',
    tenantId: '22222222-2222-4222-8222-222222222222',
    roles: ['CLIENT'],
    permissions: ['simulator:read'],
  }

  const baseInput: SimulatorInput = {
    method: 'PIX',
    amount: 100,
    currency: 'BRL',
  }

  beforeEach(() => {
    vi.clearAllMocks()
    service = new SimulatorService(
      prismaService as never,
      pricingEngineService as never,
    )
  })

  it('should return quote simulation for PIX', async () => {
    prismaService.user.findFirst.mockResolvedValueOnce({
      id: actor.sub,
      accountId: '33333333-3333-4333-8333-333333333333',
    })
    pricingEngineService.calculate.mockResolvedValueOnce({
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
    })

    const result = await service.quote(baseInput, actor)

    expect(result.method).toBe('PIX')
    expect(result.grossAmount).toBe(100)
    expect(pricingEngineService.calculate).toHaveBeenCalledWith(
      expect.objectContaining({
        tenantId: actor.tenantId,
        accountId: '33333333-3333-4333-8333-333333333333',
        method: 'PIX',
      }),
    )
  })

  it('should return fees simulation for BOLETO using BANK_SLIP method', async () => {
    prismaService.user.findFirst.mockResolvedValueOnce({
      id: actor.sub,
      accountId: '33333333-3333-4333-8333-333333333333',
    })
    pricingEngineService.calculate.mockResolvedValueOnce({
      grossAmount: '100.00',
      feeAmount: '3.50',
      commissionAmount: '0.00',
      netAmount: '96.50',
      platformFeeAmount: '3.50',
      managerFeeAmount: '0.00',
      platformOnManagerFeeAmount: '0.00',
      partnerCommissionAmount: '0.00',
      partnerCommissionCurrency: null,
      feeBreakdown: {
        currency: 'BRL',
        feePolicies: [],
        commissionPolicies: [],
      },
    })

    const result = await service.fees({ ...baseInput, method: 'BOLETO' }, actor)

    expect(result.method).toBe('BOLETO')
    expect(result.feeAmount).toBe(3.5)
    expect(pricingEngineService.calculate).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'BANK_SLIP',
      }),
    )
  })

  it('should return commissions simulation for TEV using INTRALEDGER method', async () => {
    prismaService.user.findFirst.mockResolvedValueOnce({
      id: actor.sub,
      accountId: '33333333-3333-4333-8333-333333333333',
    })
    pricingEngineService.calculate.mockResolvedValueOnce({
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
    })

    const result = await service.commissions(
      { ...baseInput, method: 'TEV' },
      actor,
    )

    expect(result.method).toBe('TEV')
    expect(result.commissionAmount).toBe(5)
    expect(pricingEngineService.calculate).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'INTRALEDGER',
      }),
    )
  })

  it('should throw USER_ACCOUNT_NOT_FOUND when user has no account', async () => {
    prismaService.user.findFirst.mockResolvedValueOnce({
      id: actor.sub,
      accountId: null,
    })

    await expect(service.quote(baseInput, actor)).rejects.toBeInstanceOf(
      AppHttpException,
    )
    await expect(service.quote(baseInput, actor)).rejects.toMatchObject({
      status: 404,
    })
  })

  it('should throw TENANT_CONTEXT_REQUIRED for platform actor', async () => {
    const platformActor: UserPayload = {
      sub: '11111111-1111-4111-8111-111111111111',
      scope: 'platform',
      roles: ['ADMIN'],
    }

    await expect(service.quote(baseInput, platformActor)).rejects.toMatchObject(
      { status: 403 },
    )
  })
})
