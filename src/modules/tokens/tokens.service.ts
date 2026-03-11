import { createHash, randomBytes } from 'node:crypto'

import { Injectable } from '@nestjs/common'

import { AppHttpException } from '@/common/errors/app-http.exception'
import { Prisma } from '@/generated/prisma/client'
import { type TokenType } from '@/generated/prisma/enums'
import { LoggerService } from '@/modules/logger/logger.service'
import { PrismaService } from '@/modules/prisma/prisma.service'

type IssueTokenInput = {
  type: TokenType
  userId: string
  tenantId?: string | null
  ttlMinutes: number
  payload?: Record<string, unknown>
  createdIp?: string | null
  createdUserAgent?: string | null
}

@Injectable()
export class TokensService {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly logger: LoggerService,
  ) {}

  async issue(input: IssueTokenInput) {
    const rawToken = randomBytes(32).toString('hex')
    const tokenHash = this.hash(rawToken)
    const expiresAt = new Date(Date.now() + input.ttlMinutes * 60 * 1000)

    const token = await this.prismaService.token.create({
      data: {
        tokenHash,
        type: input.type,
        payload: input.payload as Prisma.InputJsonValue | undefined,
        userId: input.userId,
        tenantId: input.tenantId,
        expiresAt,
        createdIp: input.createdIp,
        createdUserAgent: input.createdUserAgent,
      },
      select: {
        id: true,
        expiresAt: true,
      },
    })

    return {
      id: token.id,
      rawToken,
      expiresAt: token.expiresAt,
    }
  }

  async consume(type: TokenType, rawToken: string) {
    const tokenHash = this.hash(rawToken)
    const now = new Date()

    const token = await this.prismaService.token.findFirst({
      where: {
        tokenHash,
        type,
        usedAt: null,
        revokedAt: null,
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      },
      select: {
        id: true,
        userId: true,
        tenantId: true,
        payload: true,
        expiresAt: true,
      },
    })

    if (!token) {
      throw new AppHttpException(400, {
        code: 'INVALID_TOKEN',
        message: 'Token inválido ou expirado.',
      })
    }

    await this.prismaService.token.update({
      where: { id: token.id },
      data: {
        usedAt: now,
        lastAttemptAt: now,
        attempts: { increment: 1 },
      },
      select: { id: true },
    })

    return token
  }

  async revokeByTypeAndUser(type: TokenType, userId: string) {
    const result = await this.prismaService.token.updateMany({
      where: {
        type,
        userId,
        usedAt: null,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
    })

    this.logger.debug('TokensService.revokeByTypeAndUser', {
      type,
      userId,
      revokedCount: result.count,
    })

    return result.count
  }

  private hash(rawToken: string) {
    return createHash('sha256').update(rawToken).digest('hex')
  }
}
