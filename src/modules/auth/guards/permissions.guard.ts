import { type ExecutionContext, Injectable } from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import type { Request } from 'express'

import { PERMISSIONS_KEY } from '@/modules/auth/decorators/permissions.decorator'
import { IS_ROUTE_PUBLIC_KEY } from '@/modules/auth/decorators/route.public'
import type { UserPayload } from '@/modules/auth/strategies/jwt.strategy'

interface RequestWithUser extends Request {
  user?: UserPayload
}

@Injectable()
export class PermissionsGuard {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext) {
    const isRoutePublic = this.reflector.getAllAndOverride<boolean>(
      IS_ROUTE_PUBLIC_KEY,
      [context.getHandler(), context.getClass()],
    )

    if (isRoutePublic) {
      return true
    }

    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    )

    if (!requiredPermissions || requiredPermissions.length === 0) {
      return true
    }

    const request = context.switchToHttp().getRequest<RequestWithUser>()
    const permissions = request.user?.permissions ?? []

    return requiredPermissions.every((permission) =>
      permissions.includes(permission),
    )
  }
}
