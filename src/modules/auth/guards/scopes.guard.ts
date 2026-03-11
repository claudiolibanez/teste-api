import { type ExecutionContext, Injectable } from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import type { Request } from 'express'

import { IS_ROUTE_PUBLIC_KEY } from '@/modules/auth/decorators/route.public'
import { SCOPES_KEY } from '@/modules/auth/decorators/scopes.decorator'
import type { UserPayload } from '@/modules/auth/strategies/jwt.strategy'
import { TenancyService } from '@/modules/tenancy/tenancy.service'

interface RequestWithUser extends Request {
  user?: UserPayload
}

@Injectable()
export class ScopesGuard {
  constructor(
    private readonly reflector: Reflector,
    private readonly tenancyService: TenancyService,
  ) {}

  canActivate(context: ExecutionContext) {
    const isRoutePublic = this.reflector.getAllAndOverride<boolean>(
      IS_ROUTE_PUBLIC_KEY,
      [context.getHandler(), context.getClass()],
    )

    if (isRoutePublic) {
      return true
    }

    const requiredScopes = this.reflector.getAllAndOverride<string[]>(
      SCOPES_KEY,
      [context.getHandler(), context.getClass()],
    )

    if (!requiredScopes || requiredScopes.length === 0) {
      return true
    }

    const request = context.switchToHttp().getRequest<RequestWithUser>()
    const payload = request.user

    if (!payload || !requiredScopes.includes(payload.scope)) {
      return false
    }

    if (payload.scope === 'tenant') {
      const ctx = this.tenancyService.getContext()
      if (!ctx.tenantId || !payload.tenantId) {
        return false
      }

      return ctx.tenantId === payload.tenantId
    }

    return true
  }
}
