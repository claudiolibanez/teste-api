import { beforeEach, describe, expect, it, vi } from 'vitest'

import { AppHttpException } from '@/common/errors/app-http.exception'
import type {
  BoletoWebhookInput,
  PixWebhookInput,
  TedWebhookInput,
  TevWebhookInput,
} from '@/modules/webhook/schemas/webhook.schema'
import { WebhookService } from '@/modules/webhook/webhook.service'

describe('WebhookService', () => {
  let service: WebhookService

  const prismaService = {
    charge: {
      findFirst: vi.fn(),
      update: vi.fn(),
    },
    transfer: {
      findFirst: vi.fn(),
      update: vi.fn(),
    },
    movement: {
      findFirst: vi.fn(),
      create: vi.fn(),
    },
    $transaction: vi.fn(),
  }

  beforeEach(() => {
    vi.clearAllMocks()
    service = new WebhookService(prismaService as never)
  })

  it('should settle pix charge and create movement when webhook status is PAID', async () => {
    const payload: PixWebhookInput = {
      chargeId: '55555555-5555-4555-8555-555555555555',
      tenantId: '22222222-2222-4222-8222-222222222222',
      status: 'PAID',
      raw: { provider: 'mock' },
    }

    prismaService.$transaction.mockImplementationOnce(async (cb: any) =>
      cb({
        charge: {
          findFirst: vi.fn().mockResolvedValueOnce({
            id: payload.chargeId,
            method: 'PIX',
            amount: '120.50',
            currency: 'BRL',
            status: 'ACTIVE',
            accountId: '33333333-3333-4333-8333-333333333333',
            tenantId: payload.tenantId,
          }),
          update: vi.fn().mockResolvedValueOnce({
            id: payload.chargeId,
            method: 'PIX',
            amount: '120.50',
            currency: 'BRL',
            status: 'PAID',
            accountId: '33333333-3333-4333-8333-333333333333',
            tenantId: payload.tenantId,
            paidAt: new Date('2026-03-08T12:00:00.000Z'),
            canceledAt: null,
          }),
        },
        movement: {
          findFirst: vi.fn().mockResolvedValueOnce(null),
          create: vi.fn().mockResolvedValueOnce({ id: 'movement-1' }),
        },
      }),
    )

    const result = await service.handlePix(payload)

    expect(result.entity).toBe('PIX')
    expect(result.status).toBe('PAID')
    expect(result.processed).toBe(true)
  })

  it('should settle boleto charge without duplicate movement when already processed', async () => {
    const payload: BoletoWebhookInput = {
      gatewayChargeId: 'gw-boleto-123',
      tenantId: '22222222-2222-4222-8222-222222222222',
      status: 'PAID',
      raw: { provider: 'mock' },
    }

    prismaService.$transaction.mockImplementationOnce(async (cb: any) =>
      cb({
        charge: {
          findFirst: vi.fn().mockResolvedValueOnce({
            id: '44444444-4444-4444-8444-444444444444',
            method: 'BANK_SLIP',
            amount: '90.00',
            currency: 'BRL',
            status: 'ACTIVE',
            accountId: '33333333-3333-4333-8333-333333333333',
            tenantId: payload.tenantId,
          }),
          update: vi.fn().mockResolvedValueOnce({
            id: '44444444-4444-4444-8444-444444444444',
            method: 'BANK_SLIP',
            amount: '90.00',
            currency: 'BRL',
            status: 'PAID',
            accountId: '33333333-3333-4333-8333-333333333333',
            tenantId: payload.tenantId,
            paidAt: new Date('2026-03-08T12:00:00.000Z'),
            canceledAt: null,
          }),
        },
        movement: {
          findFirst: vi.fn().mockResolvedValueOnce({
            id: 'movement-1',
            chargeId: '44444444-4444-4444-8444-444444444444',
          }),
          create: vi.fn(),
        },
      }),
    )

    const result = await service.handleBoleto(payload)

    expect(result.entity).toBe('BOLETO')
    expect(result.status).toBe('PAID')
    expect(result.processed).toBe(true)
  })

  it('should update ted transfer status to SETTLED', async () => {
    const payload: TedWebhookInput = {
      transferId: '66666666-6666-4666-8666-666666666666',
      tenantId: '22222222-2222-4222-8222-222222222222',
      status: 'SETTLED',
      raw: { provider: 'mock' },
    }

    prismaService.transfer.findFirst.mockResolvedValueOnce({
      id: payload.transferId,
      kind: 'TED',
      status: 'PENDING',
      tenantId: payload.tenantId,
    })
    prismaService.transfer.update.mockResolvedValueOnce({
      id: payload.transferId,
      kind: 'TED',
      status: 'SETTLED',
      tenantId: payload.tenantId,
      failureCode: null,
      failureMsg: null,
    })

    const result = await service.handleTed(payload)

    expect(result.entity).toBe('TED')
    expect(result.status).toBe('SETTLED')
  })

  it('should update tev transfer status to FAILED with failure details', async () => {
    const payload: TevWebhookInput = {
      gatewayTransferId: 'gw-tev-123',
      tenantId: '22222222-2222-4222-8222-222222222222',
      status: 'FAILED',
      failureCode: 'BANK_TIMEOUT',
      failureMsg: 'timeout in provider',
      raw: { provider: 'mock' },
    }

    prismaService.transfer.findFirst.mockResolvedValueOnce({
      id: '77777777-7777-4777-8777-777777777777',
      kind: 'INTRALEDGER',
      status: 'PENDING',
      tenantId: payload.tenantId,
    })
    prismaService.transfer.update.mockResolvedValueOnce({
      id: '77777777-7777-4777-8777-777777777777',
      kind: 'INTRALEDGER',
      status: 'FAILED',
      tenantId: payload.tenantId,
      failureCode: payload.failureCode,
      failureMsg: payload.failureMsg,
    })

    const result = await service.handleTev(payload)

    expect(result.entity).toBe('TEV')
    expect(result.status).toBe('FAILED')
  })

  it('should throw PIX_CHARGE_NOT_FOUND when pix charge does not exist', async () => {
    const payload: PixWebhookInput = {
      chargeId: '55555555-5555-4555-8555-555555555555',
      tenantId: '22222222-2222-4222-8222-222222222222',
      status: 'PAID',
    }

    prismaService.$transaction.mockImplementationOnce(async (cb: any) =>
      cb({
        charge: {
          findFirst: vi.fn().mockResolvedValueOnce(null),
          update: vi.fn(),
        },
        movement: {
          findFirst: vi.fn(),
          create: vi.fn(),
        },
      }),
    )

    const action = service.handlePix(payload)

    await expect(action).rejects.toBeInstanceOf(AppHttpException)
    await expect(action).rejects.toMatchObject({ status: 404 })
  })

  it('should ignore stale pix webhook transition from PAID to ACTIVE', async () => {
    const payload: PixWebhookInput = {
      chargeId: '55555555-5555-4555-8555-555555555555',
      tenantId: '22222222-2222-4222-8222-222222222222',
      status: 'ACTIVE',
    }

    const updateSpy = vi.fn()
    prismaService.$transaction.mockImplementationOnce(async (cb: any) =>
      cb({
        charge: {
          findFirst: vi.fn().mockResolvedValueOnce({
            id: payload.chargeId,
            method: 'PIX',
            amount: '120.50',
            currency: 'BRL',
            status: 'PAID',
            accountId: '33333333-3333-4333-8333-333333333333',
            tenantId: payload.tenantId,
          }),
          update: updateSpy,
        },
        movement: {
          findFirst: vi.fn(),
          create: vi.fn(),
        },
      }),
    )

    const result = await service.handlePix(payload)

    expect(result.status).toBe('PAID')
    expect(updateSpy).not.toHaveBeenCalled()
  })

  it('should ignore duplicate movement unique conflict on pix paid webhook', async () => {
    const payload: PixWebhookInput = {
      chargeId: '55555555-5555-4555-8555-555555555555',
      tenantId: '22222222-2222-4222-8222-222222222222',
      status: 'PAID',
    }

    prismaService.$transaction.mockImplementationOnce(async (cb: any) =>
      cb({
        charge: {
          findFirst: vi.fn().mockResolvedValueOnce({
            id: payload.chargeId,
            method: 'PIX',
            amount: '120.50',
            currency: 'BRL',
            status: 'ACTIVE',
            accountId: '33333333-3333-4333-8333-333333333333',
            tenantId: payload.tenantId,
          }),
          update: vi.fn().mockResolvedValueOnce({
            id: payload.chargeId,
            status: 'PAID',
          }),
        },
        movement: {
          findFirst: vi.fn().mockResolvedValueOnce(null),
          create: vi.fn().mockRejectedValueOnce({ code: 'P2002' }),
        },
      }),
    )

    const result = await service.handlePix(payload)

    expect(result.processed).toBe(true)
    expect(result.status).toBe('PAID')
  })
})
