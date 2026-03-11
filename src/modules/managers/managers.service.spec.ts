import { beforeEach, describe, expect, it, vi } from 'vitest'

import { AppHttpException } from '@/common/errors/app-http.exception'
import type { UserPayload } from '@/modules/auth/strategies/jwt.strategy'
import { ManagersService } from '@/modules/managers/managers.service'
import type {
  CreateManagerInput,
  ListManagersQuery,
  UpdateManagerInput,
} from '@/modules/managers/schemas/managers.schema'

describe('ManagersService', () => {
  let service: ManagersService

  const prismaService = {
    user: {
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      count: vi.fn(),
      findMany: vi.fn(),
    },
    $transaction: vi.fn(),
  }

  const hasherService = {
    hash: vi.fn(),
  }

  const platformActor: UserPayload = {
    sub: '11111111-1111-4111-8111-111111111111',
    scope: 'platform',
    roles: ['ADMIN'],
    permissions: ['managers:read', 'managers:create', 'managers:update'],
  }

  const tenantActor: UserPayload = {
    sub: '11111111-1111-4111-8111-111111111111',
    scope: 'tenant',
    tenantId: '22222222-2222-4222-8222-222222222222',
    roles: ['ADMIN'],
    permissions: ['managers:read', 'managers:create', 'managers:update'],
  }

  beforeEach(() => {
    vi.clearAllMocks()
    service = new ManagersService(
      prismaService as never,
      hasherService as never,
    )
  })

  it('should allow platform admin to list managers from all tenants', async () => {
    const query: ListManagersQuery = { page: 1, limit: 20 }

    prismaService.$transaction.mockResolvedValueOnce([
      1,
      [
        {
          id: '33333333-3333-4333-8333-333333333333',
          name: 'Manager Platform',
          email: 'manager@tenant.com',
          role: 'MANAGER',
          status: 'ACTIVE',
          isVerified: true,
          tenantId: '22222222-2222-4222-8222-222222222222',
          createdAt: new Date('2026-03-08T00:00:00.000Z'),
          updatedAt: new Date('2026-03-08T00:00:00.000Z'),
        },
      ],
    ])

    const result = await service.findAll(query, platformActor)

    expect(result.total).toBe(1)
    expect(result.managers).toHaveLength(1)
    expect(prismaService.user.count).toHaveBeenCalledWith({
      where: { role: 'MANAGER', deletedAt: null },
    })
  })

  it('should restrict tenant admin listing to own tenant', async () => {
    prismaService.$transaction.mockResolvedValueOnce([0, []])

    await service.findAll(
      { page: 1, limit: 20, tenantId: '99999999-9999-4999-8999-999999999999' },
      tenantActor,
    )

    expect(prismaService.user.count).toHaveBeenCalledWith({
      where: {
        role: 'MANAGER',
        deletedAt: null,
        tenantId: '22222222-2222-4222-8222-222222222222',
      },
    })
  })

  it('should create manager in explicit tenant when actor is platform admin', async () => {
    const input: CreateManagerInput = {
      name: 'Manager A',
      email: 'manager-a@tenant.com',
      password: 'StrongPass#123',
      tenantId: '22222222-2222-4222-8222-222222222222',
      status: 'ACTIVE',
      isVerified: true,
    }

    prismaService.user.findFirst.mockResolvedValueOnce(null)
    hasherService.hash.mockResolvedValueOnce('hashed-password')
    prismaService.user.create.mockResolvedValueOnce({
      id: '33333333-3333-4333-8333-333333333333',
      name: 'Manager A',
      email: 'manager-a@tenant.com',
      role: 'MANAGER',
      status: 'ACTIVE',
      isVerified: true,
      tenantId: '22222222-2222-4222-8222-222222222222',
      createdAt: new Date('2026-03-08T00:00:00.000Z'),
      updatedAt: new Date('2026-03-08T00:00:00.000Z'),
    })

    const result = await service.create(input, platformActor)

    expect(result.role).toBe('MANAGER')
    expect(prismaService.user.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          tenantId: '22222222-2222-4222-8222-222222222222',
          role: 'MANAGER',
        }),
      }),
    )
  })

  it('should reject tenant admin trying to create manager in another tenant', async () => {
    const action = service.create(
      {
        name: 'Manager B',
        email: 'manager-b@tenant.com',
        password: 'StrongPass#123',
        tenantId: '99999999-9999-4999-8999-999999999999',
      },
      tenantActor,
    )

    await expect(action).rejects.toBeInstanceOf(AppHttpException)
    await expect(action).rejects.toMatchObject({ status: 403 })
  })

  it('should block and unblock manager status', async () => {
    prismaService.user.findFirst.mockResolvedValue({
      id: '33333333-3333-4333-8333-333333333333',
      role: 'MANAGER',
      tenantId: '22222222-2222-4222-8222-222222222222',
    })

    prismaService.user.update.mockResolvedValueOnce({
      id: '33333333-3333-4333-8333-333333333333',
      name: 'Manager A',
      email: 'manager-a@tenant.com',
      role: 'MANAGER',
      status: 'INACTIVE',
      isVerified: true,
      tenantId: '22222222-2222-4222-8222-222222222222',
      createdAt: new Date('2026-03-08T00:00:00.000Z'),
      updatedAt: new Date('2026-03-08T00:00:00.000Z'),
    })

    const blocked = await service.block(
      '33333333-3333-4333-8333-333333333333',
      tenantActor,
    )
    expect(blocked.status).toBe('INACTIVE')

    prismaService.user.update.mockResolvedValueOnce({
      id: '33333333-3333-4333-8333-333333333333',
      name: 'Manager A',
      email: 'manager-a@tenant.com',
      role: 'MANAGER',
      status: 'ACTIVE',
      isVerified: true,
      tenantId: '22222222-2222-4222-8222-222222222222',
      createdAt: new Date('2026-03-08T00:00:00.000Z'),
      updatedAt: new Date('2026-03-08T00:00:00.000Z'),
    })

    const unblocked = await service.unblock(
      '33333333-3333-4333-8333-333333333333',
      tenantActor,
    )
    expect(unblocked.status).toBe('ACTIVE')
  })

  it('should update manager fields and password hash', async () => {
    const input: UpdateManagerInput = {
      name: 'Manager Updated',
      password: 'NewStrongPass#123',
    }

    prismaService.user.findFirst.mockResolvedValueOnce({
      id: '33333333-3333-4333-8333-333333333333',
      role: 'MANAGER',
      email: 'manager-a@tenant.com',
      tenantId: '22222222-2222-4222-8222-222222222222',
    })
    hasherService.hash.mockResolvedValueOnce('new-hashed-password')
    prismaService.user.update.mockResolvedValueOnce({
      id: '33333333-3333-4333-8333-333333333333',
      name: 'Manager Updated',
      email: 'manager-a@tenant.com',
      role: 'MANAGER',
      status: 'ACTIVE',
      isVerified: true,
      tenantId: '22222222-2222-4222-8222-222222222222',
      createdAt: new Date('2026-03-08T00:00:00.000Z'),
      updatedAt: new Date('2026-03-08T00:00:00.000Z'),
    })

    const result = await service.update(
      '33333333-3333-4333-8333-333333333333',
      input,
      tenantActor,
    )

    expect(result.name).toBe('Manager Updated')
    expect(hasherService.hash).toHaveBeenCalledWith('NewStrongPass#123')
    expect(prismaService.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ passwordHash: 'new-hashed-password' }),
      }),
    )
  })
})
