import { Injectable } from '@nestjs/common'

import { AppHttpException } from '@/common/errors/app-http.exception'
import type { UserPayload } from '@/modules/auth/strategies/jwt.strategy'
import { PrismaService } from '@/modules/prisma/prisma.service'
import type {
  TenantLegalSettingsResponse,
  UpdateTenantLegalSettingsInput,
} from '@/modules/settings/schemas/settings.schema'
import { TenancyService } from '@/modules/tenancy/tenancy.service'

@Injectable()
export class SettingsService {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly tenancyService: TenancyService,
  ) {}

  async updateTenantLegalSettings(
    input: UpdateTenantLegalSettingsInput,
    actor: UserPayload,
  ): Promise<TenantLegalSettingsResponse> {
    this.ensureTenantOrPlatformAdmin(actor)
    const tenantId = this.resolveTargetTenantId(actor, input.tenantId)

    await this.ensureTenantExists(tenantId)

    const data: {
      termsOfUse?: string | null
      termsOfUseUrl?: string | null
      privacyPolicy?: string | null
      privacyPolicyUrl?: string | null
    } = {}

    if (Object.prototype.hasOwnProperty.call(input, 'termsOfUse')) {
      data.termsOfUse = input.termsOfUse ?? null
    }

    if (Object.prototype.hasOwnProperty.call(input, 'termsOfUseUrl')) {
      data.termsOfUseUrl = input.termsOfUseUrl ?? null
    }

    if (Object.prototype.hasOwnProperty.call(input, 'privacyPolicy')) {
      data.privacyPolicy = input.privacyPolicy ?? null
    }

    if (Object.prototype.hasOwnProperty.call(input, 'privacyPolicyUrl')) {
      data.privacyPolicyUrl = input.privacyPolicyUrl ?? null
    }

    const settings = await this.prismaService.globalSettings.upsert({
      where: { tenantId },
      create: {
        tenantId,
        ...data,
      },
      update: data,
      select: {
        tenantId: true,
        termsOfUse: true,
        termsOfUseUrl: true,
        privacyPolicy: true,
        privacyPolicyUrl: true,
        updatedAt: true,
      },
    })

    return settings
  }

  private ensureTenantExists(tenantId: string) {
    return this.prismaService.tenant
      .findFirst({
        where: { id: tenantId, deletedAt: null },
        select: { id: true },
      })
      .then((tenant) => {
        if (!tenant) {
          throw new AppHttpException(404, {
            code: 'TENANT_NOT_FOUND',
            message: 'Tenant não encontrado.',
            details: { tenantId },
          })
        }
      })
  }

  private resolveTargetTenantId(actor: UserPayload, inputTenantId?: string) {
    if (actor.scope === 'platform') {
      if (!inputTenantId) {
        throw new AppHttpException(400, {
          code: 'TENANT_ID_REQUIRED',
          message: 'tenantId é obrigatório para escopo platform.',
        })
      }

      return inputTenantId
    }

    const tenantId = this.tenancyService.getTenantId()

    if (!tenantId) {
      throw new AppHttpException(403, {
        code: 'TENANT_CONTEXT_REQUIRED',
        message: 'Esta operação exige contexto de tenant.',
      })
    }

    return tenantId
  }

  private ensureTenantOrPlatformAdmin(actor: UserPayload) {
    const isAdmin = actor.roles?.includes('ADMIN')
    const isAllowedScope =
      actor.scope === 'platform' || actor.scope === 'tenant'

    if (!isAllowedScope || !isAdmin) {
      throw new AppHttpException(403, {
        code: 'INSUFFICIENT_ROLE_SCOPE',
        message:
          'Ação permitida apenas para admin com escopo tenant ou platform.',
      })
    }
  }
}
