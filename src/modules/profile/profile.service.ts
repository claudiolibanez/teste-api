import { Injectable } from '@nestjs/common'

import { AppHttpException } from '@/common/errors/app-http.exception'
import type { UserPayload } from '@/modules/auth/strategies/jwt.strategy'
import { PrismaService } from '@/modules/prisma/prisma.service'

@Injectable()
export class ProfileService {
  constructor(private readonly prismaService: PrismaService) {}

  async me(actor: UserPayload) {
    const user = await this.prismaService.user.findUnique({
      where: { id: actor.sub },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        isVerified: true,
        accountId: true,
        tenantId: true,
      },
    })

    if (!user) {
      throw new AppHttpException(404, {
        code: 'USER_NOT_FOUND',
        message: 'Usuário não encontrado.',
      })
    }

    const scope: 'platform' | 'tenant' = user.tenantId ? 'tenant' : 'platform'

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
      isVerified: user.isVerified,
      accountId: user.accountId,
      tenantId: user.tenantId,
      scope,
      roles: actor.roles ?? [user.role],
      permissions: actor.permissions ?? [],
    }
  }
}
