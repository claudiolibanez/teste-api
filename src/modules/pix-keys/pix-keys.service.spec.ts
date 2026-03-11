import { beforeEach, describe, expect, it, vi } from 'vitest'

import { AppHttpException } from '@/common/errors/app-http.exception'
import { PixKeysService } from '@/modules/pix-keys/pix-keys.service'
import type { CreatePixKeyInput } from '@/modules/pix-keys/schemas/pix-keys.schema'

describe('PixKeysService', () => {
  let service: PixKeysService

  const prismaService = {
    account: {
      findFirst: vi.fn(),
    },
    pixKey: {
      create: vi.fn(),
      findMany: vi.fn(),
      deleteMany: vi.fn(),
    },
  }

  const tenancyService = {
    getTenantId: vi.fn(),
  }

  const createInput: CreatePixKeyInput = {
    accountId: '33333333-3333-4333-8333-333333333333',
    type: 'EMAIL',
    value: 'financeiro@empresa.com',
  }

  beforeEach(() => {
    vi.clearAllMocks()

    service = new PixKeysService(
      prismaService as never,
      tenancyService as never,
    )
  })

  it('should be able to create pix key', async () => {
    tenancyService.getTenantId.mockReturnValueOnce(
      '22222222-2222-4222-8222-222222222222',
    )

    prismaService.account.findFirst.mockResolvedValueOnce({
      id: '33333333-3333-4333-8333-333333333333',
      tenantId: '22222222-2222-4222-8222-222222222222',
    })

    prismaService.pixKey.create.mockResolvedValueOnce({
      id: '44444444-4444-4444-8444-444444444444',
      accountId: '33333333-3333-4333-8333-333333333333',
      tenantId: '22222222-2222-4222-8222-222222222222',
      type: 'EMAIL',
      value: 'financeiro@empresa.com',
      status: 'ACTIVE',
      createdAt: new Date('2026-03-08T00:00:00.000Z'),
      updatedAt: new Date('2026-03-08T00:00:00.000Z'),
    })

    const result = await service.create(createInput)

    expect(result.id).toBe('44444444-4444-4444-8444-444444444444')
    expect(result.type).toBe('EMAIL')
    expect(result.status).toBe('ACTIVE')
  })

  it('should throw ACCOUNT_NOT_FOUND when account does not exist in tenant', async () => {
    tenancyService.getTenantId.mockReturnValueOnce(
      '22222222-2222-4222-8222-222222222222',
    )

    prismaService.account.findFirst.mockResolvedValueOnce(null)

    await expect(service.create(createInput)).rejects.toMatchObject({
      status: 404,
    })
  })

  it('should throw PIX_KEY_ALREADY_EXISTS on unique conflict', async () => {
    tenancyService.getTenantId.mockReturnValueOnce(
      '22222222-2222-4222-8222-222222222222',
    )

    prismaService.account.findFirst.mockResolvedValueOnce({
      id: '33333333-3333-4333-8333-333333333333',
      tenantId: '22222222-2222-4222-8222-222222222222',
    })

    prismaService.pixKey.create.mockRejectedValueOnce({ code: 'P2002' })

    const action = service.create(createInput)

    await expect(action).rejects.toBeInstanceOf(AppHttpException)
    await expect(action).rejects.toMatchObject({ status: 409 })
  })

  it('should be able to list pix keys by tenant', async () => {
    tenancyService.getTenantId.mockReturnValueOnce(
      '22222222-2222-4222-8222-222222222222',
    )

    prismaService.pixKey.findMany.mockResolvedValueOnce([
      {
        id: '44444444-4444-4444-8444-444444444444',
        accountId: '33333333-3333-4333-8333-333333333333',
        tenantId: '22222222-2222-4222-8222-222222222222',
        type: 'EMAIL',
        value: 'financeiro@empresa.com',
        status: 'ACTIVE',
        createdAt: new Date('2026-03-08T00:00:00.000Z'),
        updatedAt: new Date('2026-03-08T00:00:00.000Z'),
      },
    ])

    const result = await service.findAll()

    expect(result).toHaveLength(1)
    expect(prismaService.pixKey.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { tenantId: '22222222-2222-4222-8222-222222222222' },
      }),
    )
  })

  it('should be able to delete pix key by id in tenant', async () => {
    tenancyService.getTenantId.mockReturnValueOnce(
      '22222222-2222-4222-8222-222222222222',
    )

    prismaService.pixKey.deleteMany.mockResolvedValueOnce({ count: 1 })

    await service.remove('44444444-4444-4444-8444-444444444444')

    expect(prismaService.pixKey.deleteMany).toHaveBeenCalledWith({
      where: {
        id: '44444444-4444-4444-8444-444444444444',
        tenantId: '22222222-2222-4222-8222-222222222222',
      },
    })
  })

  it('should throw PIX_KEY_NOT_FOUND when removing missing key', async () => {
    tenancyService.getTenantId.mockReturnValueOnce(
      '22222222-2222-4222-8222-222222222222',
    )

    prismaService.pixKey.deleteMany.mockResolvedValueOnce({ count: 0 })

    await expect(
      service.remove('44444444-4444-4444-8444-444444444444'),
    ).rejects.toMatchObject({ status: 404 })
  })
})
