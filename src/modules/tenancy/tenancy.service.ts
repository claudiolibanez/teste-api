import { Injectable } from '@nestjs/common'

import { RequestContextService } from '@/common/context/request-context.service'
import { AppHttpException } from '@/common/errors/app-http.exception'
import { EnvService } from '@/modules/env/env.service'
import { PrismaService } from '@/modules/prisma/prisma.service'
import { buildTenancyConfig } from '@/modules/tenancy/tenancy.config'
import type { TenancyContext } from '@/modules/tenancy/tenancy.types'
import { type Tenant, tenantSchema } from '@/modules/tenancy/tenant.schema'

type ScopeDecision = {
  scope: 'platform' | 'tenant'
  subdomain?: string
  tenantSlug?: string
}

type CacheEntry = {
  value: Tenant
  expiresAt: number
}

@Injectable()
export class TenancyService {
  private readonly cache = new Map<string, CacheEntry>()
  private readonly config

  constructor(
    private readonly envService: EnvService,
    private readonly prismaService: PrismaService,
    private readonly requestContext: RequestContextService,
  ) {
    this.config = buildTenancyConfig(this.envService)
  }

  getContext(): TenancyContext {
    const ctx = this.requestContext.get()

    if (!ctx) {
      return {
        scopes: ['platform'],
        host: null,
        subdomain: null,
        tenantId: null,
        tenantSlug: null,
        isPlatform: true,
      }
    }

    return {
      scopes: [ctx.scope],
      host: ctx.host ?? null,
      subdomain: ctx.subdomain ?? null,
      tenantId: ctx.tenantId ?? null,
      tenantSlug: ctx.tenantSlug ?? null,
      isPlatform: ctx.scope === 'platform',
    }
  }

  getTenantId() {
    return this.getContext().tenantId
  }

  isPlatformContext() {
    return this.getContext().isPlatform
  }

  shouldTrustProxy() {
    return this.config.trustProxy
  }

  decideScope(host: string): ScopeDecision {
    const normalizedHost = host.trim().toLowerCase()
    const { rootDomain, reservedSubdomains } = this.config

    if (!normalizedHost) {
      return { scope: 'platform' }
    }

    if (normalizedHost === rootDomain) {
      return { scope: 'platform' }
    }

    if (!normalizedHost.endsWith(`.${rootDomain}`)) {
      return { scope: 'platform' }
    }

    const left = normalizedHost.slice(
      0,
      normalizedHost.length - `.${rootDomain}`.length,
    )
    const slug = left.split('.')[0]?.trim().toLowerCase()

    if (!slug) {
      return { scope: 'platform', subdomain: slug }
    }

    this.validateSlug(slug)

    if (reservedSubdomains.has(slug)) {
      return { scope: 'platform', subdomain: slug }
    }

    return {
      scope: 'tenant',
      subdomain: slug,
      tenantSlug: slug,
    }
  }

  async resolveTenantBySlug(slug: string): Promise<Tenant> {
    const normalizedSlug = slug.trim().toLowerCase()
    const now = Date.now()
    const cached = this.cache.get(normalizedSlug)

    if (cached && cached.expiresAt > now) {
      return cached.value
    }

    const row = await this.prismaService.tenant.findUnique({
      where: { slug: normalizedSlug },
      select: {
        id: true,
        slug: true,
        status: true,
        name: true,
        createdAt: true,
      },
    })

    if (!row) {
      throw new AppHttpException(404, {
        code: 'TENANT_NOT_FOUND',
        message: 'Tenant não encontrado.',
        details: { slug: normalizedSlug },
      })
    }

    const tenant = tenantSchema.parse(row)

    if (tenant.status !== 'ACTIVE') {
      throw new AppHttpException(403, {
        code: 'TENANT_INACTIVE',
        message: 'Tenant inativo.',
        details: { slug: normalizedSlug, status: tenant.status },
      })
    }

    const ttlMs = this.config.cacheTtlMs

    this.cache.set(normalizedSlug, {
      value: tenant,
      expiresAt: now + ttlMs,
    })

    return tenant
  }

  assertTenantSubdomain(tenantSlug: string, resolvedTenantSlug: string) {
    if (tenantSlug === 'backoffice') {
      return
    }

    if (tenantSlug !== resolvedTenantSlug) {
      throw new AppHttpException(403, {
        code: 'TENANT_SUBDOMAIN_MISMATCH',
        message: 'Subdomínio não corresponde ao tenant resolvido.',
        details: {
          tenantSlug,
          resolvedTenantSlug,
        },
      })
    }
  }

  private validateSlug(slug: string) {
    if (!/^[a-z0-9-]{2,63}$/.test(slug)) {
      throw new AppHttpException(400, {
        code: 'INVALID_TENANT_SLUG',
        message: 'Subdomínio do tenant inválido.',
        details: { slug },
      })
    }
  }
}
