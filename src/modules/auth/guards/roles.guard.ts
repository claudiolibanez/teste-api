import { type ExecutionContext, Injectable } from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import type { Request } from 'express'

import { ROLES_KEY } from '@/modules/auth/decorators/roles.decorator'
import { IS_ROUTE_PUBLIC_KEY } from '@/modules/auth/decorators/route.public'
import type { UserPayload } from '@/modules/auth/strategies/jwt.strategy'

interface RequestWithUser extends Request {
  user?: UserPayload
}

@Injectable()
export class RolesGuard {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext) {
    const isRoutePublic = this.reflector.getAllAndOverride<boolean>(
      IS_ROUTE_PUBLIC_KEY,
      [context.getHandler(), context.getClass()],
    )

    if (isRoutePublic) {
      return true
    }

    const requiredRoles = this.reflector.getAllAndOverride<string[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    )

    if (!requiredRoles || requiredRoles.length === 0) {
      return true
    }

    const request = context.switchToHttp().getRequest<RequestWithUser>()
    const payload = request.user
    const roles = payload?.roles ?? []

    if (!payload) {
      return false
    }

    if (payload.scope === 'platform') {
      return roles.includes('ADMIN')
    }

    return requiredRoles.some((role) => roles.includes(role))
  }
}
