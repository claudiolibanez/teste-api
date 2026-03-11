import { randomBytes } from 'node:crypto'

import { Injectable } from '@nestjs/common'

import { AppHttpException } from '@/common/errors/app-http.exception'
import type { UserPayload } from '@/modules/auth/strategies/jwt.strategy'
import { LoggerService } from '@/modules/logger/logger.service'
import type {
  CreateManagerCodeInput,
  ListManagerCodesQuery,
} from '@/modules/manager-code/schemas/manager-code.schema'
import { MessageBrokerService } from '@/modules/message-broker/message-broker.service'
import { PrismaService } from '@/modules/prisma/prisma.service'
import { TenancyService } from '@/modules/tenancy/tenancy.service'

@Injectable()
export class ManagerCodeService {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly tenancyService: TenancyService,
    private readonly messageBrokerService: MessageBrokerService,
    private readonly logger: LoggerService,
  ) {}

  async create(input: CreateManagerCodeInput, actor: UserPayload) {
    this.ensureTenantManager(actor)
    const tenantId = this.requireTenantId()

    const isUnlimited = input.isUnlimited ?? !input.maxUsers

    const code = this.generateCode(10)

    const created = await this.prismaService.accountManagerCode.create({
      data: {
        tenantId,
        code,
        managerId: actor.sub,
        maxUsers: isUnlimited ? null : (input.maxUsers ?? null),
        isUnlimited,
        status: 'ACTIVE',
        validFrom: input.validFrom ?? new Date(),
        validTo: input.validTo,
      },
      select: {
        id: true,
        code: true,
        managerId: true,
        maxUsers: true,
        isUnlimited: true,
        usedCount: true,
        status: true,
        validFrom: true,
        validTo: true,
        tenantId: true,
        createdAt: true,
        updatedAt: true,
      },
    })

    await this.messageBrokerService.publish('manager-codes.created', {
      tenantId,
      managerId: actor.sub,
      managerCodeId: created.id,
      code: created.code,
      isUnlimited: created.isUnlimited,
      maxUsers: created.maxUsers,
    })

    return created
  }

  async list(query: ListManagerCodesQuery, actor: UserPayload) {
    this.ensureTenantManager(actor)
    const tenantId = this.requireTenantId()
    const skip = (query.page - 1) * query.limit

    const where = {
      tenantId,
      managerId: actor.sub,
      ...(query.status ? { status: query.status } : {}),
    }

    const [total, codes] = await this.prismaService.$transaction([
      this.prismaService.accountManagerCode.count({ where }),
      this.prismaService.accountManagerCode.findMany({
        where,
        select: {
          id: true,
          code: true,
          managerId: true,
          maxUsers: true,
          isUnlimited: true,
          usedCount: true,
          status: true,
          validFrom: true,
          validTo: true,
          tenantId: true,
          createdAt: true,
          updatedAt: true,
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: query.limit,
      }),
    ])

    return { codes, total }
  }

  async revoke(id: string, actor: UserPayload) {
    this.ensureTenantManager(actor)
    const tenantId = this.requireTenantId()

    const existing = await this.prismaService.accountManagerCode.findFirst({
      where: { id, tenantId, managerId: actor.sub },
      select: { id: true, status: true },
    })

    if (!existing) {
      throw new AppHttpException(404, {
        code: 'MANAGER_CODE_NOT_FOUND',
        message: 'Código do manager não encontrado.',
        details: { id },
      })
    }

    if (existing.status === 'REVOKED') {
      return existing
    }

    const revoked = await this.prismaService.accountManagerCode.update({
      where: { id },
      data: {
        status: 'REVOKED',
      },
      select: {
        id: true,
        code: true,
        status: true,
        managerId: true,
        tenantId: true,
        updatedAt: true,
      },
    })

    await this.messageBrokerService.publish('manager-codes.revoked', {
      tenantId,
      managerId: actor.sub,
      managerCodeId: revoked.id,
    })

    return revoked
  }

  async validateForOnboarding(tenantId: string, code: string) {
    const normalizedCode = code.trim().toUpperCase()
    const now = new Date()

    const managerCode = await this.prismaService.accountManagerCode.findFirst({
      where: {
        tenantId,
        code: normalizedCode,
      },
      select: {
        id: true,
        code: true,
        managerId: true,
        maxUsers: true,
        isUnlimited: true,
        usedCount: true,
        status: true,
        validFrom: true,
        validTo: true,
      },
    })

    if (!managerCode) {
      throw new AppHttpException(400, {
        code: 'INVALID_MANAGER_CODE',
        message: 'Código do manager inválido.',
      })
    }

    if (managerCode.status !== 'ACTIVE') {
      throw new AppHttpException(400, {
        code: 'INVALID_MANAGER_CODE_STATUS',
        message: 'Código do manager inativo ou revogado.',
      })
    }

    if (managerCode.validFrom > now) {
      throw new AppHttpException(400, {
        code: 'MANAGER_CODE_NOT_STARTED',
        message: 'Código do manager ainda não está vigente.',
      })
    }

    if (managerCode.validTo && managerCode.validTo < now) {
      throw new AppHttpException(400, {
        code: 'MANAGER_CODE_EXPIRED',
        message: 'Código do manager expirado.',
      })
    }

    if (
      !managerCode.isUnlimited &&
      managerCode.maxUsers !== null &&
      managerCode.usedCount >= managerCode.maxUsers
    ) {
      throw new AppHttpException(400, {
        code: 'MANAGER_CODE_LIMIT_EXCEEDED',
        message: 'Código do manager atingiu o limite de uso.',
      })
    }

    return managerCode
  }

  private requireTenantId() {
    const tenantId = this.tenancyService.getTenantId()

    if (!tenantId) {
      throw new AppHttpException(403, {
        code: 'TENANT_CONTEXT_REQUIRED',
        message: 'Esta operação exige contexto de tenant.',
      })
    }

    return tenantId
  }

  private ensureTenantManager(actor: UserPayload) {
    const isTenantManager =
      actor.scope === 'tenant' && actor.roles?.includes('MANAGER')

    if (!isTenantManager) {
      this.logger.warn('ManagerCodeService.insufficientRoleScope', {
        actorId: actor.sub,
        actorScope: actor.scope,
        roles: actor.roles,
      })
      throw new AppHttpException(403, {
        code: 'INSUFFICIENT_ROLE_SCOPE',
        message: 'Ação permitida apenas para manager de tenant.',
      })
    }
  }

  private generateCode(length: number) {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
    const bytes = randomBytes(length)

    return Array.from(bytes)
      .map((value) => alphabet[value % alphabet.length])
      .join('')
  }
}
