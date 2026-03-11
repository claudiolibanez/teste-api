import { Injectable } from '@nestjs/common'

import { AppHttpException } from '@/common/errors/app-http.exception'
import type { UserPayload } from '@/modules/auth/strategies/jwt.strategy'
import { CacheService } from '@/modules/cache/cache.service'
import { EnvService } from '@/modules/env/env.service'
import { LoggerService } from '@/modules/logger/logger.service'
import { MessageBrokerService } from '@/modules/message-broker/message-broker.service'
import { PrismaService } from '@/modules/prisma/prisma.service'

type SessionActor = Pick<UserPayload, 'sub' | 'scope' | 'roles'>
type SessionListItem = {
  id: string
  userAgent: string | null
  ipAddress: string | null
  deviceName: string | null
  createdAt: Date
  lastSeenAt: Date
  expiresAt: Date
  revokedAt: Date | null
  mfaCompletedAt: Date | null
  mfaMethod: string | null
  mfaRememberedUntil: Date | null
  userId: string
  tenantId: string | null
}

@Injectable()
export class SessionsService {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly envService: EnvService,
    private readonly cacheService: CacheService,
    private readonly messageBrokerService: MessageBrokerService,
    private readonly logger: LoggerService,
  ) {}

  async list(actor: SessionActor, requestedUserId?: string) {
    const userId = this.resolveTargetUserId(actor, requestedUserId)
    const listCacheKey = this.getSessionsListCacheKey(actor, userId)
    const cached = await this.cacheService.getJson<{
      userId: string
      sessions: SessionListItem[]
    }>(listCacheKey)

    if (cached) {
      this.logger.debug('SessionsService.list cache hit', {
        actorId: actor.sub,
        actorScope: actor.scope,
        userId,
        total: cached.sessions.length,
      })
      return cached
    }

    const sessions = await this.prismaService.session.findMany({
      where: {
        userId,
        revokedAt: null,
      },
      select: {
        id: true,
        userAgent: true,
        ipAddress: true,
        deviceName: true,
        createdAt: true,
        lastSeenAt: true,
        expiresAt: true,
        revokedAt: true,
        mfaCompletedAt: true,
        mfaMethod: true,
        mfaRememberedUntil: true,
        userId: true,
        tenantId: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    })

    this.logger.debug('SessionsService.list', {
      actorId: actor.sub,
      actorScope: actor.scope,
      userId,
      total: sessions.length,
    })

    const payload = { userId, sessions }
    await this.cacheService.setJson(
      listCacheKey,
      payload,
      this.getCacheTtlSeconds(),
    )

    return payload
  }

  async revokeOne(
    actor: SessionActor,
    sessionId: string,
    requestedUserId?: string,
  ) {
    const session = await this.prismaService.session.findUnique({
      where: { id: sessionId },
      select: {
        id: true,
        userId: true,
        revokedAt: true,
      },
    })

    if (!session || session.revokedAt) {
      throw new AppHttpException(404, {
        code: 'SESSION_NOT_FOUND',
        message: 'Sessão não encontrada.',
        details: { id: sessionId },
      })
    }

    if (requestedUserId && requestedUserId !== session.userId) {
      throw new AppHttpException(404, {
        code: 'SESSION_NOT_FOUND',
        message: 'Sessão não encontrada.',
        details: { id: sessionId, userId: requestedUserId },
      })
    }

    this.assertCanActOnUser(actor, session.userId)

    const updated = await this.prismaService.session.update({
      where: { id: sessionId },
      data: { revokedAt: new Date() },
      select: {
        id: true,
        userId: true,
        revokedAt: true,
      },
    })

    this.logger.log('SessionsService.revokeOne success', {
      actorId: actor.sub,
      actorScope: actor.scope,
      sessionId: updated.id,
      userId: updated.userId,
    })

    await this.invalidateSessionsCache(updated.userId)
    await this.messageBrokerService.publish('sessions.revoked', {
      sessionId: updated.id,
      userId: updated.userId,
      actorId: actor.sub,
      actorScope: actor.scope,
    })

    return {
      revoked: true,
      sessionId: updated.id,
      userId: updated.userId,
      revokedAt: updated.revokedAt?.toISOString() ?? new Date().toISOString(),
    }
  }

  async revokeAll(actor: SessionActor, requestedUserId?: string) {
    const userId = this.resolveTargetUserId(actor, requestedUserId)

    const result = await this.prismaService.session.updateMany({
      where: {
        userId,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
    })

    this.logger.log('SessionsService.revokeAll success', {
      actorId: actor.sub,
      actorScope: actor.scope,
      userId,
      revokedCount: result.count,
    })

    await this.invalidateSessionsCache(userId)
    await this.messageBrokerService.publish('sessions.revokedAll', {
      userId,
      revokedCount: result.count,
      actorId: actor.sub,
      actorScope: actor.scope,
    })

    return {
      userId,
      revokedCount: result.count,
    }
  }

  private resolveTargetUserId(actor: SessionActor, requestedUserId?: string) {
    if (!requestedUserId) {
      return actor.sub
    }

    this.assertCanActOnUser(actor, requestedUserId)
    return requestedUserId
  }

  private assertCanActOnUser(actor: SessionActor, targetUserId: string) {
    if (actor.sub === targetUserId) {
      return
    }

    if (actor.scope === 'platform' && (actor.roles ?? []).includes('ADMIN')) {
      return
    }

    throw new AppHttpException(403, {
      code: 'INSUFFICIENT_ROLE_SCOPE',
      message: 'Acesso negado para o escopo/perfil atual.',
      details: {
        actorId: actor.sub,
        targetUserId,
      },
    })
  }

  private getCacheTtlSeconds() {
    return this.envService.get('REDIS_CACHE_TTL_SECONDS')
  }

  private getSessionsListCacheKey(actor: SessionActor, userId: string) {
    return `sessions:list:actor:${actor.sub}:scope:${actor.scope}:target:${userId}`
  }

  private async invalidateSessionsCache(userId: string) {
    await this.cacheService.deleteByPrefix('sessions:list:')
    this.logger.debug('SessionsService.cacheInvalidated', { userId })
  }
}
