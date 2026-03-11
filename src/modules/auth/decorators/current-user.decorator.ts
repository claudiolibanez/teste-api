import { createParamDecorator, type ExecutionContext } from '@nestjs/common'
import type { Request } from 'express'

import type { UserPayload } from '@/modules/auth/strategies/jwt.strategy'

interface RequestWithUser extends Request {
  user: UserPayload
}

export const CurrentUser = createParamDecorator(
  (_: never, context: ExecutionContext): UserPayload => {
    const request = context.switchToHttp().getRequest<RequestWithUser>()

    return request.user
  },
)
