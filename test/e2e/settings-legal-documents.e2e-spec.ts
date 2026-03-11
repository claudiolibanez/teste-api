import type {
  CanActivate,
  ExecutionContext,
  INestApplication,
} from '@nestjs/common'
import { Injectable } from '@nestjs/common'
import { APP_GUARD } from '@nestjs/core'
import { Test } from '@nestjs/testing'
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

import { PrismaService } from '@/modules/prisma/prisma.service'
import { SettingsController } from '@/modules/settings/settings.controller'
import { SettingsService } from '@/modules/settings/settings.service'
import { TenancyService } from '@/modules/tenancy/tenancy.service'
import { ValidationModule } from '@/modules/validation/validation.module'

@Injectable()
class AuthStubGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest()
    req.user = {
      sub: '11111111-1111-4111-8111-111111111111',
      scope: 'tenant',
      roles: ['ADMIN'],
      permissions: ['settings:update'],
    }
    return true
  }
}

describe('Settings legal documents e2e', () => {
  let app: INestApplication
  let httpApp: any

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

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [ValidationModule],
      controllers: [SettingsController],
      providers: [
        SettingsService,
        { provide: PrismaService, useValue: prismaService },
        { provide: TenancyService, useValue: tenancyService },
        { provide: APP_GUARD, useClass: AuthStubGuard },
      ],
    }).compile()

    app = moduleRef.createNestApplication()
    await app.init()
    httpApp = app.getHttpAdapter().getInstance()
  })

  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterAll(async () => {
    await app.close()
  })

  it('should be able to update legal documents via PATCH /settings/legal-documents', async () => {
    tenancyService.getTenantId.mockReturnValueOnce(
      '22222222-2222-4222-8222-222222222222',
    )

    prismaService.tenant.findFirst.mockResolvedValueOnce({
      id: '22222222-2222-4222-8222-222222222222',
    })

    prismaService.globalSettings.upsert.mockResolvedValueOnce({
      tenantId: '22222222-2222-4222-8222-222222222222',
      termsOfUse: 'Tenant terms of use',
      termsOfUseUrl: 'https://tenant.example.com/terms',
      privacyPolicy: 'Tenant privacy policy',
      privacyPolicyUrl: null,
      updatedAt: new Date('2026-03-08T00:00:00.000Z'),
    })

    const response = await request(httpApp)
      .patch('/settings/legal-documents')
      .send({
        termsOfUse: 'Tenant terms of use',
        termsOfUseUrl: 'https://tenant.example.com/terms',
        privacyPolicy: 'Tenant privacy policy',
      })
      .expect(200)

    expect(response.body.tenantId).toBe('22222222-2222-4222-8222-222222222222')
    expect(response.body.termsOfUse).toBe('Tenant terms of use')
    expect(response.body.privacyPolicy).toBe('Tenant privacy policy')
    expect(prismaService.globalSettings.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { tenantId: '22222222-2222-4222-8222-222222222222' },
      }),
    )
  })

  it('should be return 400 when payload has no legal settings fields', async () => {
    await request(httpApp)
      .patch('/settings/legal-documents')
      .send({ tenantId: '22222222-2222-4222-8222-222222222222' })
      .expect(400)

    expect(prismaService.globalSettings.upsert).not.toHaveBeenCalled()
  })
})
