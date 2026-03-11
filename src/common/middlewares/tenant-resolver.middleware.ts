import { Injectable, type NestMiddleware } from '@nestjs/common'
import type { NextFunction, Request, Response } from 'express'

import { RequestContextService } from '@/common/context/request-context.service'
import { AppHttpException } from '@/common/errors/app-http.exception'
import { EnvService } from '@/modules/env/env.service'
import { TenancyService } from '@/modules/tenancy/tenancy.service'

@Injectable()
export class TenantResolverMiddleware implements NestMiddleware {
  constructor(
    private readonly ctx: RequestContextService,
    private readonly envService: EnvService,
    private readonly tenancy: TenancyService,
  ) {}

  async use(req: Request, _res: Response, next: NextFunction) {
    const host = this.getTrustedHost(req)
    const decision = this.tenancy.decideScope(host)

    if (decision.scope === 'platform') {
      this.ctx.set({
        scope: 'platform',
        host,
        subdomain: decision.subdomain,
        tenantId: undefined,
        tenantSlug: undefined,
      })
      return next()
    }

    const slug = decision.tenantSlug

    if (!slug) {
      throw new AppHttpException(400, {
        code: 'INVALID_TENANT_SLUG',
        message: 'Subdomínio do tenant inválido.',
      })
    }

    const tenant = await this.tenancy.resolveTenantBySlug(slug)
    this.tenancy.assertTenantSubdomain(slug, tenant.slug)

    this.ctx.set({
      scope: 'tenant',
      host,
      subdomain: slug,
      tenantId: tenant.id,
      tenantSlug: tenant.slug,
    })

    return next()
  }

  private getTrustedHost(req: Request) {
    const trustProxy = this.envService.get('TENANCY_TRUST_PROXY')
    const forwardedHost = trustProxy ? req.header('x-forwarded-host') : null
    const raw = (forwardedHost || req.header('host') || '')
      .split(',')[0]
      .trim()
      .toLowerCase()

    return raw.split(':')[0] || ''
  }
}
