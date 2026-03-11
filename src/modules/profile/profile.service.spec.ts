import { Test } from '@nestjs/testing'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { AppHttpException } from '@/common/errors/app-http.exception'
import type { UserPayload } from '@/modules/auth/strategies/jwt.strategy'
import { PrismaService } from '@/modules/prisma/prisma.service'
import { ProfileService } from '@/modules/profile/profile.service'

describe('ProfileService', () => {
  let service: ProfileService

  const prismaService = {
    user: {
      findUnique: vi.fn(),
    },
  }

  const actor: UserPayload = {
    sub: '11111111-1111-4111-8111-111111111111',
    scope: 'tenant',
    tenantId: '22222222-2222-4222-8222-222222222222',
    roles: ['MANAGER'],
    permissions: ['profile:read'],
  }

  beforeEach(async () => {
    vi.clearAllMocks()

    const moduleRef = await Test.createTestingModule({
      providers: [
        ProfileService,
        { provide: PrismaService, useValue: prismaService },
      ],
    }).compile()

    service = moduleRef.get(ProfileService)
  })

  it('returns authenticated user profile', async () => {
    prismaService.user.findUnique.mockResolvedValueOnce({
      id: actor.sub,
      name: 'User Name',
      email: 'user@example.com',
      role: 'MANAGER',
      status: 'ACTIVE',
      isVerified: true,
      accountId: '33333333-3333-4333-8333-333333333333',
      tenantId: actor.tenantId,
    })

    const result = await service.me(actor)

    expect(result.id).toBe(actor.sub)
    expect(result.scope).toBe('tenant')
    expect(result.roles).toEqual(['MANAGER'])
    expect(result.permissions).toEqual(['profile:read'])
  })

  it('throws USER_NOT_FOUND when actor user does not exist', async () => {
    prismaService.user.findUnique.mockResolvedValueOnce(null)

    const action = service.me(actor)

    await expect(action).rejects.toBeInstanceOf(AppHttpException)
    await expect(action).rejects.toMatchObject({ status: 404 })
  })
})
