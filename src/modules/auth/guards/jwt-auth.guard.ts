import { type ExecutionContext, Injectable } from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { AuthGuard } from '@nestjs/passport'

import { IS_ROUTE_PUBLIC_KEY } from '@/modules/auth/decorators/route.public'

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private reflector: Reflector) {
    super()
  }

  canActivate(context: ExecutionContext) {
    const isRoutePublic = this.reflector.getAllAndOverride<boolean>(
      IS_ROUTE_PUBLIC_KEY,
      [context.getHandler(), context.getClass()],
    )

    if (isRoutePublic) {
      return true
    }

    return super.canActivate(context)
  }
}
