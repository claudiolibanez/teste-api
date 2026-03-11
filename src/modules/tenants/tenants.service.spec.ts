import { Test } from '@nestjs/testing'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { AppHttpException } from '@/common/errors/app-http.exception'
import { LoggerService } from '@/modules/logger/logger.service'
import { PrismaService } from '@/modules/prisma/prisma.service'
import { TenantsService } from '@/modules/tenants/tenants.service'

describe('TenantsService', () => {
  let service: TenantsService

  const prismaService = {
    tenant: {
      findUnique: vi.fn(),
      create: vi.fn(),
      count: vi.fn(),
      findMany: vi.fn(),
      findFirst: vi.fn(),
      update: vi.fn(),
    },
    $transaction: vi.fn(),
  }

  const logger = {
    log: vi.fn(),
  }

  beforeEach(async () => {
    vi.clearAllMocks()

    const moduleRef = await Test.createTestingModule({
      providers: [
        TenantsService,
        { provide: PrismaService, useValue: prismaService },
        { provide: LoggerService, useValue: logger },
      ],
    }).compile()

    service = moduleRef.get(TenantsService)
  })

  it('creates tenant when slug is available', async () => {
    prismaService.tenant.findUnique.mockResolvedValueOnce(null)
    prismaService.tenant.create.mockResolvedValueOnce({
      id: '11111111-1111-4111-8111-111111111111',
      name: 'Tenant A',
      slug: 'tenant-a',
      status: 'ACTIVE',
      primaryDomainId: null,
      createdAt: new Date('2026-03-10T00:00:00.000Z'),
      updatedAt: new Date('2026-03-10T00:00:00.000Z'),
      deletedAt: null,
    })

    const result = await service.create({
      name: 'Tenant A',
      slug: 'tenant-a',
      status: 'ACTIVE',
    })

    expect(result.slug).toBe('tenant-a')
    expect(prismaService.tenant.create).toHaveBeenCalledOnce()
  })

  it('throws TENANT_SLUG_ALREADY_IN_USE when slug exists', async () => {
    prismaService.tenant.findUnique.mockResolvedValueOnce({
      id: '11111111-1111-4111-8111-111111111111',
    })

    const action = service.create({
      name: 'Tenant A',
      slug: 'tenant-a',
      status: 'ACTIVE',
    })

    await expect(action).rejects.toBeInstanceOf(AppHttpException)
    await expect(action).rejects.toMatchObject({ status: 409 })
  })

  it('lists tenants with pagination', async () => {
    prismaService.$transaction.mockResolvedValueOnce([
      1,
      [
        {
          id: '11111111-1111-4111-8111-111111111111',
          name: 'Tenant A',
          slug: 'tenant-a',
          status: 'ACTIVE',
          primaryDomainId: null,
          createdAt: new Date('2026-03-10T00:00:00.000Z'),
          updatedAt: new Date('2026-03-10T00:00:00.000Z'),
          deletedAt: null,
        },
      ],
    ])

    const result = await service.findAll({ page: 1, limit: 20 })

    expect(result.total).toBe(1)
    expect(result.tenants).toHaveLength(1)
  })

  it('throws TENANT_NOT_FOUND when id does not exist', async () => {
    prismaService.tenant.findFirst.mockResolvedValueOnce(null)

    const action = service.findById('11111111-1111-4111-8111-111111111111')

    await expect(action).rejects.toBeInstanceOf(AppHttpException)
    await expect(action).rejects.toMatchObject({ status: 404 })
  })

  it('updates tenant with provided fields only', async () => {
    prismaService.tenant.findFirst.mockResolvedValueOnce({
      id: '11111111-1111-4111-8111-111111111111',
      slug: 'tenant-a',
    })
    prismaService.tenant.update.mockResolvedValueOnce({
      id: '11111111-1111-4111-8111-111111111111',
      name: 'Tenant B',
      slug: 'tenant-a',
      status: 'INACTIVE',
      primaryDomainId: null,
      createdAt: new Date('2026-03-10T00:00:00.000Z'),
      updatedAt: new Date('2026-03-10T00:00:00.000Z'),
      deletedAt: null,
    })

    const result = await service.update(
      '11111111-1111-4111-8111-111111111111',
      {
        name: 'Tenant B',
        status: 'INACTIVE',
      },
    )

    expect(result.name).toBe('Tenant B')
    expect(prismaService.tenant.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          name: 'Tenant B',
          status: 'INACTIVE',
        }),
      }),
    )
  })
})
