import { beforeEach, describe, expect, it, vi } from 'vitest'

import { AppHttpException } from '@/common/errors/app-http.exception'
import { WalletsService } from '@/modules/wallets/wallets.service'

describe('WalletsService', () => {
  let service: WalletsService

  const prismaService = {
    account: {
      findFirst: vi.fn(),
    },
    wallet: {
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
  }

  const tenancyService = {
    getTenantId: vi.fn(),
  }

  beforeEach(() => {
    vi.clearAllMocks()

    service = new WalletsService(
      prismaService as never,
      tenancyService as never,
    )
  })

  it('should be able to add balance', async () => {
    tenancyService.getTenantId.mockReturnValueOnce(
      '11111111-1111-4111-8111-111111111111',
    )

    prismaService.account.findFirst.mockResolvedValueOnce({
      id: '22222222-2222-4222-8222-222222222222',
      tenantId: '11111111-1111-4111-8111-111111111111',
    })

    prismaService.wallet.findUnique.mockResolvedValueOnce({
      id: '33333333-3333-4333-8333-333333333333',
      balance: 100,
      blockedBalance: 10,
      currency: 'BRL',
      kind: 'DEFAULT',
      accountId: '22222222-2222-4222-8222-222222222222',
      tenantId: '11111111-1111-4111-8111-111111111111',
    })

    prismaService.wallet.update.mockResolvedValueOnce({
      id: '33333333-3333-4333-8333-333333333333',
      balance: 150,
      blockedBalance: 10,
      currency: 'BRL',
      kind: 'DEFAULT',
      accountId: '22222222-2222-4222-8222-222222222222',
      tenantId: '11111111-1111-4111-8111-111111111111',
    })

    const result = await service.addBalance(
      '22222222-2222-4222-8222-222222222222',
      50,
    )

    expect(result.balance).toBe(150)
    expect(result.blockedBalance).toBe(10)
    expect(result.availableBalance).toBe(140)
  })

  it('should be able to block balance when available amount is enough', async () => {
    tenancyService.getTenantId.mockReturnValueOnce(
      '11111111-1111-4111-8111-111111111111',
    )

    prismaService.account.findFirst.mockResolvedValueOnce({
      id: '22222222-2222-4222-8222-222222222222',
      tenantId: '11111111-1111-4111-8111-111111111111',
    })

    prismaService.wallet.findUnique.mockResolvedValueOnce({
      id: '33333333-3333-4333-8333-333333333333',
      balance: 120,
      blockedBalance: 20,
      currency: 'BRL',
      kind: 'DEFAULT',
      accountId: '22222222-2222-4222-8222-222222222222',
      tenantId: '11111111-1111-4111-8111-111111111111',
    })

    prismaService.wallet.update.mockResolvedValueOnce({
      id: '33333333-3333-4333-8333-333333333333',
      balance: 120,
      blockedBalance: 70,
      currency: 'BRL',
      kind: 'DEFAULT',
      accountId: '22222222-2222-4222-8222-222222222222',
      tenantId: '11111111-1111-4111-8111-111111111111',
    })

    const result = await service.blockBalance(
      '22222222-2222-4222-8222-222222222222',
      50,
    )

    expect(result.blockedBalance).toBe(70)
    expect(result.availableBalance).toBe(50)
  })

  it('should be throw INSUFFICIENT_AVAILABLE_BALANCE when block amount is greater than available', async () => {
    tenancyService.getTenantId.mockReturnValueOnce(
      '11111111-1111-4111-8111-111111111111',
    )

    prismaService.account.findFirst.mockResolvedValueOnce({
      id: '22222222-2222-4222-8222-222222222222',
      tenantId: '11111111-1111-4111-8111-111111111111',
    })

    prismaService.wallet.findUnique.mockResolvedValueOnce({
      id: '33333333-3333-4333-8333-333333333333',
      balance: 40,
      blockedBalance: 30,
      currency: 'BRL',
      kind: 'DEFAULT',
      accountId: '22222222-2222-4222-8222-222222222222',
      tenantId: '11111111-1111-4111-8111-111111111111',
    })

    const action = service.blockBalance(
      '22222222-2222-4222-8222-222222222222',
      20,
    )

    await expect(action).rejects.toBeInstanceOf(AppHttpException)
    await expect(action).rejects.toMatchObject({ status: 409 })
  })

  it('should be able to get balance', async () => {
    tenancyService.getTenantId.mockReturnValueOnce(
      '11111111-1111-4111-8111-111111111111',
    )

    prismaService.account.findFirst.mockResolvedValueOnce({
      id: '22222222-2222-4222-8222-222222222222',
      tenantId: '11111111-1111-4111-8111-111111111111',
    })

    prismaService.wallet.findUnique.mockResolvedValueOnce({
      id: '33333333-3333-4333-8333-333333333333',
      balance: 90,
      blockedBalance: 15,
      currency: 'BRL',
      kind: 'DEFAULT',
      accountId: '22222222-2222-4222-8222-222222222222',
      tenantId: '11111111-1111-4111-8111-111111111111',
    })

    const result = await service.getBalance(
      '22222222-2222-4222-8222-222222222222',
    )

    expect(result.balance).toBe(90)
    expect(result.blockedBalance).toBe(15)
    expect(result.availableBalance).toBe(75)
  })

  it('should be able to unblock balance', async () => {
    tenancyService.getTenantId.mockReturnValueOnce(
      '11111111-1111-4111-8111-111111111111',
    )

    prismaService.account.findFirst.mockResolvedValueOnce({
      id: '22222222-2222-4222-8222-222222222222',
      tenantId: '11111111-1111-4111-8111-111111111111',
    })

    prismaService.wallet.findUnique.mockResolvedValueOnce({
      id: '33333333-3333-4333-8333-333333333333',
      balance: 120,
      blockedBalance: 50,
      currency: 'BRL',
      kind: 'DEFAULT',
      accountId: '22222222-2222-4222-8222-222222222222',
      tenantId: '11111111-1111-4111-8111-111111111111',
    })

    prismaService.wallet.update.mockResolvedValueOnce({
      id: '33333333-3333-4333-8333-333333333333',
      balance: 120,
      blockedBalance: 20,
      currency: 'BRL',
      kind: 'DEFAULT',
      accountId: '22222222-2222-4222-8222-222222222222',
      tenantId: '11111111-1111-4111-8111-111111111111',
    })

    const result = await service.unblockBalance(
      '22222222-2222-4222-8222-222222222222',
      30,
    )

    expect(result.blockedBalance).toBe(20)
    expect(result.availableBalance).toBe(100)
  })

  it('should be throw INSUFFICIENT_BLOCKED_BALANCE when unblock amount is greater than blocked', async () => {
    tenancyService.getTenantId.mockReturnValueOnce(
      '11111111-1111-4111-8111-111111111111',
    )

    prismaService.account.findFirst.mockResolvedValueOnce({
      id: '22222222-2222-4222-8222-222222222222',
      tenantId: '11111111-1111-4111-8111-111111111111',
    })

    prismaService.wallet.findUnique.mockResolvedValueOnce({
      id: '33333333-3333-4333-8333-333333333333',
      balance: 120,
      blockedBalance: 10,
      currency: 'BRL',
      kind: 'DEFAULT',
      accountId: '22222222-2222-4222-8222-222222222222',
      tenantId: '11111111-1111-4111-8111-111111111111',
    })

    await expect(
      service.unblockBalance('22222222-2222-4222-8222-222222222222', 20),
    ).rejects.toMatchObject({ status: 409 })
  })

  it('should be able to reset balance', async () => {
    tenancyService.getTenantId.mockReturnValueOnce(
      '11111111-1111-4111-8111-111111111111',
    )

    prismaService.account.findFirst.mockResolvedValueOnce({
      id: '22222222-2222-4222-8222-222222222222',
      tenantId: '11111111-1111-4111-8111-111111111111',
    })

    prismaService.wallet.findUnique.mockResolvedValueOnce({
      id: '33333333-3333-4333-8333-333333333333',
      balance: 250,
      blockedBalance: 70,
      currency: 'BRL',
      kind: 'DEFAULT',
      accountId: '22222222-2222-4222-8222-222222222222',
      tenantId: '11111111-1111-4111-8111-111111111111',
    })

    prismaService.wallet.update.mockResolvedValueOnce({
      id: '33333333-3333-4333-8333-333333333333',
      balance: 0,
      blockedBalance: 0,
      currency: 'BRL',
      kind: 'DEFAULT',
      accountId: '22222222-2222-4222-8222-222222222222',
      tenantId: '11111111-1111-4111-8111-111111111111',
    })

    const result = await service.resetBalance(
      '22222222-2222-4222-8222-222222222222',
    )

    expect(result.balance).toBe(0)
    expect(result.blockedBalance).toBe(0)
    expect(result.availableBalance).toBe(0)
  })
})
