import { beforeEach, describe, expect, it, vi } from 'vitest'

import { AppHttpException } from '@/common/errors/app-http.exception'
import { SettingsService } from '@/modules/settings/settings.service'

describe('SettingsService', () => {
  let service: SettingsService

  const prismaService = {
    tenant: {
      findFirst: vi.fn(),
    },
    globalSettings: {
      upsert: vi.fn(),
    },
  }

  const tenancyService = {
    getTenantId: vi.fn(),
  }

  beforeEach(() => {
    vi.clearAllMocks()

    service = new SettingsService(
      prismaService as never,
      tenancyService as never,
    )
  })

  it('should be able to update legal documents for tenant scope using tenant context', async () => {
    tenancyService.getTenantId.mockReturnValueOnce(
      '11111111-1111-4111-8111-111111111111',
    )

    prismaService.tenant.findFirst.mockResolvedValueOnce({
      id: '11111111-1111-4111-8111-111111111111',
    })

    prismaService.globalSettings.upsert.mockResolvedValueOnce({
      tenantId: '11111111-1111-4111-8111-111111111111',
      termsOfUse: 'Tenant terms',
      termsOfUseUrl: null,
      privacyPolicy: 'Tenant privacy policy',
      privacyPolicyUrl: null,
      updatedAt: new Date('2026-03-08T00:00:00.000Z'),
    })

    const result = await service.updateTenantLegalSettings(
      {
        termsOfUse: 'Tenant terms',
        privacyPolicy: 'Tenant privacy policy',
      },
      {
        sub: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
        scope: 'tenant',
        tenantId: '11111111-1111-4111-8111-111111111111',
        roles: ['ADMIN'],
      },
    )

    expect(prismaService.tenant.findFirst).toHaveBeenCalledWith({
      where: {
        id: '11111111-1111-4111-8111-111111111111',
        deletedAt: null,
      },
      select: { id: true },
    })

    expect(prismaService.globalSettings.upsert).toHaveBeenCalledWith({
      where: { tenantId: '11111111-1111-4111-8111-111111111111' },
      create: {
        tenantId: '11111111-1111-4111-8111-111111111111',
        termsOfUse: 'Tenant terms',
        privacyPolicy: 'Tenant privacy policy',
      },
      update: {
        termsOfUse: 'Tenant terms',
        privacyPolicy: 'Tenant privacy policy',
      },
      select: {
        tenantId: true,
        termsOfUse: true,
        termsOfUseUrl: true,
        privacyPolicy: true,
        privacyPolicyUrl: true,
        updatedAt: true,
      },
    })

    expect(result.tenantId).toBe('11111111-1111-4111-8111-111111111111')
  })

  it('should be able to update legal documents for platform scope when tenantId is provided', async () => {
    prismaService.tenant.findFirst.mockResolvedValueOnce({
      id: '22222222-2222-4222-8222-222222222222',
    })

    prismaService.globalSettings.upsert.mockResolvedValueOnce({
      tenantId: '22222222-2222-4222-8222-222222222222',
      termsOfUse: null,
      termsOfUseUrl: 'https://tenant-b.example.com/terms',
      privacyPolicy: null,
      privacyPolicyUrl: null,
      updatedAt: new Date('2026-03-08T00:00:00.000Z'),
    })

    await service.updateTenantLegalSettings(
      {
        tenantId: '22222222-2222-4222-8222-222222222222',
        termsOfUseUrl: 'https://tenant-b.example.com/terms',
      },
      {
        sub: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
        scope: 'platform',
        roles: ['ADMIN'],
      },
    )

    expect(prismaService.globalSettings.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { tenantId: '22222222-2222-4222-8222-222222222222' },
      }),
    )

    expect(prismaService.globalSettings.upsert).not.toHaveBeenCalledWith(
      expect.objectContaining({
        where: { tenantId: '11111111-1111-4111-8111-111111111111' },
      }),
    )
  })

  it('should be throw TENANT_ID_REQUIRED for platform scope without tenantId', async () => {
    await expect(
      service.updateTenantLegalSettings(
        {
          termsOfUse: 'Terms',
        },
        {
          sub: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
          scope: 'platform',
          roles: ['ADMIN'],
        },
      ),
    ).rejects.toBeInstanceOf(AppHttpException)

    await expect(
      service.updateTenantLegalSettings(
        {
          termsOfUse: 'Terms',
        },
        {
          sub: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
          scope: 'platform',
          roles: ['ADMIN'],
        },
      ),
    ).rejects.toMatchObject({ status: 400 })
  })

  it('should be throw TENANT_CONTEXT_REQUIRED for tenant scope without tenant context', async () => {
    tenancyService.getTenantId.mockReturnValueOnce(null)

    await expect(
      service.updateTenantLegalSettings(
        {
          privacyPolicy: 'Policy',
        },
        {
          sub: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
          scope: 'tenant',
          roles: ['ADMIN'],
        },
      ),
    ).rejects.toMatchObject({ status: 403 })
  })

  it('should be throw TENANT_NOT_FOUND when target tenant does not exist', async () => {
    tenancyService.getTenantId.mockReturnValueOnce(
      '33333333-3333-4333-8333-333333333333',
    )

    prismaService.tenant.findFirst.mockResolvedValueOnce(null)

    await expect(
      service.updateTenantLegalSettings(
        {
          termsOfUse: 'Terms',
        },
        {
          sub: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
          scope: 'tenant',
          roles: ['ADMIN'],
        },
      ),
    ).rejects.toMatchObject({ status: 404 })

    expect(prismaService.globalSettings.upsert).not.toHaveBeenCalled()
  })

  it('should be able to clear legal fields with null values', async () => {
    tenancyService.getTenantId.mockReturnValueOnce(
      '44444444-4444-4444-8444-444444444444',
    )

    prismaService.tenant.findFirst.mockResolvedValueOnce({
      id: '44444444-4444-4444-8444-444444444444',
    })

    prismaService.globalSettings.upsert.mockResolvedValueOnce({
      tenantId: '44444444-4444-4444-8444-444444444444',
      termsOfUse: null,
      termsOfUseUrl: null,
      privacyPolicy: null,
      privacyPolicyUrl: null,
      updatedAt: new Date('2026-03-08T00:00:00.000Z'),
    })

    await service.updateTenantLegalSettings(
      {
        termsOfUse: null,
        privacyPolicy: null,
      },
      {
        sub: 'ffffffff-ffff-4fff-8fff-ffffffffffff',
        scope: 'tenant',
        roles: ['ADMIN'],
      },
    )

    expect(prismaService.globalSettings.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        update: {
          termsOfUse: null,
          privacyPolicy: null,
        },
      }),
    )
  })

  it('should be throw INSUFFICIENT_ROLE_SCOPE for non-admin actor', async () => {
    await expect(
      service.updateTenantLegalSettings(
        {
          termsOfUse: 'Terms',
        },
        {
          sub: 'abababab-abab-4bab-8bab-abababababab',
          scope: 'tenant',
          roles: ['MANAGER'],
        },
      ),
    ).rejects.toMatchObject({ status: 403 })
  })
})
