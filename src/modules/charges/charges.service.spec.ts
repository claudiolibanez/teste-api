import { beforeEach, describe, expect, it, vi } from 'vitest'

import { AppHttpException } from '@/common/errors/app-http.exception'
import { ChargesService } from '@/modules/charges/charges.service'
import type { CreatePixChargeInput } from '@/modules/charges/schemas/charges.schema'

describe('ChargesService', () => {
  let service: ChargesService

  const prismaService = {
    account: {
      findFirst: vi.fn(),
    },
    pixKey: {
      findFirst: vi.fn(),
    },
    charge: {
      create: vi.fn(),
      findFirst: vi.fn(),
    },
  }

  const tenancyService = {
    getTenantId: vi.fn(),
  }

  const createInput: CreatePixChargeInput = {
    accountId: '33333333-3333-4333-8333-333333333333',
    amount: 120.5,
    currency: 'BRL',
    merchantReference: 'order-123',
    idempotencyKey: 'idem-123',
  }

  beforeEach(() => {
    vi.clearAllMocks()
    service = new ChargesService(
      prismaService as never,
      tenancyService as never,
    )
  })

  it('should be able to create pix charge when account has active pix key', async () => {
    tenancyService.getTenantId.mockReturnValueOnce(
      '22222222-2222-4222-8222-222222222222',
    )

    prismaService.account.findFirst.mockResolvedValueOnce({
      id: '33333333-3333-4333-8333-333333333333',
      tenantId: '22222222-2222-4222-8222-222222222222',
    })

    prismaService.pixKey.findFirst.mockResolvedValueOnce({
      id: '44444444-4444-4444-8444-444444444444',
      accountId: '33333333-3333-4333-8333-333333333333',
      tenantId: '22222222-2222-4222-8222-222222222222',
      status: 'ACTIVE',
    })

    prismaService.charge.create.mockResolvedValueOnce({
      id: '55555555-5555-4555-8555-555555555555',
      method: 'PIX',
      amount: '120.5',
      currency: 'BRL',
      status: 'ACTIVE',
      accountId: '33333333-3333-4333-8333-333333333333',
      tenantId: '22222222-2222-4222-8222-222222222222',
      merchantReference: 'order-123',
      idempotencyKey: 'idem-123',
      createdAt: new Date('2026-03-08T00:00:00.000Z'),
      paidAt: null,
      canceledAt: null,
      expiresAt: null,
      pixEmv: null,
    })

    const result = await service.createPix(createInput)

    expect(result.id).toBe('55555555-5555-4555-8555-555555555555')
    expect(result.method).toBe('PIX')
    expect(result.amount).toBe(120.5)
  })

  it('should throw ACCOUNT_NOT_FOUND when account does not exist in tenant', async () => {
    tenancyService.getTenantId.mockReturnValueOnce(
      '22222222-2222-4222-8222-222222222222',
    )
    prismaService.account.findFirst.mockResolvedValueOnce(null)

    await expect(service.createPix(createInput)).rejects.toMatchObject({
      status: 404,
    })
  })

  it('should throw PIX_KEY_REQUIRED when no active pix key exists', async () => {
    tenancyService.getTenantId.mockReturnValueOnce(
      '22222222-2222-4222-8222-222222222222',
    )

    prismaService.account.findFirst.mockResolvedValueOnce({
      id: '33333333-3333-4333-8333-333333333333',
      tenantId: '22222222-2222-4222-8222-222222222222',
    })

    prismaService.pixKey.findFirst.mockResolvedValueOnce(null)

    const action = service.createPix(createInput)

    await expect(action).rejects.toBeInstanceOf(AppHttpException)
    await expect(action).rejects.toMatchObject({ status: 409 })
  })

  it('should be able to fetch pix charge by id in tenant', async () => {
    tenancyService.getTenantId.mockReturnValueOnce(
      '22222222-2222-4222-8222-222222222222',
    )

    prismaService.charge.findFirst.mockResolvedValueOnce({
      id: '55555555-5555-4555-8555-555555555555',
      method: 'PIX',
      amount: '120.5',
      currency: 'BRL',
      status: 'ACTIVE',
      accountId: '33333333-3333-4333-8333-333333333333',
      tenantId: '22222222-2222-4222-8222-222222222222',
      merchantReference: 'order-123',
      idempotencyKey: 'idem-123',
      createdAt: new Date('2026-03-08T00:00:00.000Z'),
      paidAt: null,
      canceledAt: null,
      expiresAt: null,
      pixEmv: null,
    })

    const result = await service.findPixById(
      '55555555-5555-4555-8555-555555555555',
    )

    expect(result.id).toBe('55555555-5555-4555-8555-555555555555')
    expect(result.method).toBe('PIX')
    expect(result.amount).toBe(120.5)
  })

  it('should throw CHARGE_NOT_FOUND when pix charge is missing', async () => {
    tenancyService.getTenantId.mockReturnValueOnce(
      '22222222-2222-4222-8222-222222222222',
    )
    prismaService.charge.findFirst.mockResolvedValueOnce(null)

    await expect(
      service.findPixById('55555555-5555-4555-8555-555555555555'),
    ).rejects.toMatchObject({ status: 404 })
  })
})
