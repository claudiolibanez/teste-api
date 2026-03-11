import { Injectable } from '@nestjs/common'

import { AppHttpException } from '@/common/errors/app-http.exception'
import type { UserPayload } from '@/modules/auth/strategies/jwt.strategy'
import { HasherService } from '@/modules/hasher/hasher.service'
import type {
  CreateManagerInput,
  ListManagersQuery,
  UpdateManagerInput,
} from '@/modules/managers/schemas/managers.schema'
import { PrismaService } from '@/modules/prisma/prisma.service'

type AccessActor = Pick<UserPayload, 'scope' | 'tenantId'>

@Injectable()
export class ManagersService {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly hasherService: HasherService,
  ) {}

  async findAll(query: ListManagersQuery, actor: AccessActor) {
    const { tenantId } = this.resolveTenantFilter(actor, query.tenantId)
    const { page, limit, name, email, status, isVerified } = query
    const skip = (page - 1) * limit

    const where = {
      role: 'MANAGER' as const,
      deletedAt: null,
      ...(tenantId ? { tenantId } : {}),
      ...(name
        ? { name: { contains: name, mode: 'insensitive' as const } }
        : {}),
      ...(email
        ? { email: { contains: email, mode: 'insensitive' as const } }
        : {}),
      ...(status ? { status } : {}),
      ...(typeof isVerified === 'boolean' ? { isVerified } : {}),
    }

    const [total, managers] = await this.prismaService.$transaction([
      this.prismaService.user.count({ where }),
      this.prismaService.user.findMany({
        where,
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          status: true,
          isVerified: true,
          tenantId: true,
          createdAt: true,
          updatedAt: true,
        },
        orderBy: {
          createdAt: 'desc',
        },
        skip,
        take: limit,
      }),
    ])

    return { total, managers }
  }

  async create(input: CreateManagerInput, actor: AccessActor) {
    const tenantId = this.resolveTenantForCreate(actor, input.tenantId)
    const existing = await this.prismaService.user.findFirst({
      where: { email: input.email },
      select: { id: true },
    })

    if (existing) {
      throw new AppHttpException(409, {
        code: 'MANAGER_EMAIL_ALREADY_IN_USE',
        message: 'Já existe gerente com o e-mail informado.',
        details: { email: input.email },
      })
    }

    const passwordHash = await this.hasherService.hash(input.password)

    return this.prismaService.user.create({
      data: {
        name: input.name,
        email: input.email,
        passwordHash,
        role: 'MANAGER',
        status: input.status ?? 'ACTIVE',
        isVerified: input.isVerified ?? false,
        tenantId,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        isVerified: true,
        tenantId: true,
        createdAt: true,
        updatedAt: true,
      },
    })
  }

  async update(id: string, input: UpdateManagerInput, actor: AccessActor) {
    const manager = await this.findManagerForActor(id, actor)

    if (input.email && input.email !== manager.email) {
      const emailInUse = await this.prismaService.user.findFirst({
        where: { email: input.email, id: { not: id } },
        select: { id: true },
      })

      if (emailInUse) {
        throw new AppHttpException(409, {
          code: 'MANAGER_EMAIL_ALREADY_IN_USE',
          message: 'Já existe gerente com o e-mail informado.',
          details: { email: input.email },
        })
      }
    }

    const passwordHash = input.password
      ? await this.hasherService.hash(input.password)
      : undefined

    return this.prismaService.user.update({
      where: { id },
      data: {
        ...(input.name ? { name: input.name } : {}),
        ...(input.email ? { email: input.email } : {}),
        ...(input.status ? { status: input.status } : {}),
        ...(typeof input.isVerified === 'boolean'
          ? { isVerified: input.isVerified }
          : {}),
        ...(passwordHash ? { passwordHash } : {}),
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        isVerified: true,
        tenantId: true,
        createdAt: true,
        updatedAt: true,
      },
    })
  }

  async block(id: string, actor: AccessActor) {
    await this.findManagerForActor(id, actor)
    return this.updateStatus(id, 'INACTIVE')
  }

  async unblock(id: string, actor: AccessActor) {
    await this.findManagerForActor(id, actor)
    return this.updateStatus(id, 'ACTIVE')
  }

  private async updateStatus(id: string, status: 'ACTIVE' | 'INACTIVE') {
    return this.prismaService.user.update({
      where: { id },
      data: { status },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        isVerified: true,
        tenantId: true,
        createdAt: true,
        updatedAt: true,
      },
    })
  }

  private async findManagerForActor(id: string, actor: AccessActor) {
    const where = {
      id,
      role: 'MANAGER' as const,
      deletedAt: null,
      ...(actor.scope === 'tenant' ? { tenantId: actor.tenantId } : {}),
    }

    const manager = await this.prismaService.user.findFirst({
      where,
      select: {
        id: true,
        role: true,
        email: true,
        tenantId: true,
      },
    })

    if (!manager) {
      throw new AppHttpException(404, {
        code: 'MANAGER_NOT_FOUND',
        message: 'Gerente não encontrado.',
        details: { id },
      })
    }

    return manager
  }

  private resolveTenantFilter(actor: AccessActor, queryTenantId?: string) {
    if (actor.scope === 'tenant') {
      if (!actor.tenantId) {
        throw new AppHttpException(403, {
          code: 'TENANT_CONTEXT_REQUIRED',
          message: 'Esta operação exige contexto de tenant.',
        })
      }

      return { tenantId: actor.tenantId }
    }

    return { tenantId: queryTenantId }
  }

  private resolveTenantForCreate(actor: AccessActor, inputTenantId?: string) {
    if (actor.scope === 'tenant') {
      if (!actor.tenantId) {
        throw new AppHttpException(403, {
          code: 'TENANT_CONTEXT_REQUIRED',
          message: 'Esta operação exige contexto de tenant.',
        })
      }

      if (inputTenantId && inputTenantId !== actor.tenantId) {
        throw new AppHttpException(403, {
          code: 'CANNOT_MANAGE_OTHER_TENANT',
          message: 'Admin do tenant não pode gerenciar outro tenant.',
          details: { tenantId: inputTenantId },
        })
      }

      return actor.tenantId
    }

    if (!inputTenantId) {
      throw new AppHttpException(400, {
        code: 'TENANT_ID_REQUIRED',
        message: 'Informe tenantId para criar gerente no escopo platform.',
      })
    }

    return inputTenantId
  }
}
