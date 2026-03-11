import { Injectable } from '@nestjs/common'

import { AppHttpException } from '@/common/errors/app-http.exception'
import { Prisma } from '@/generated/prisma/client'
import type { UserPayload } from '@/modules/auth/strategies/jwt.strategy'
import { CacheService } from '@/modules/cache/cache.service'
import { EnvService } from '@/modules/env/env.service'
import { HasherService } from '@/modules/hasher/hasher.service'
import { LoggerService } from '@/modules/logger/logger.service'
import { MessageBrokerService } from '@/modules/message-broker/message-broker.service'
import { PrismaService } from '@/modules/prisma/prisma.service'
import { TenancyService } from '@/modules/tenancy/tenancy.service'
import type { CreateUserInput } from '@/modules/users/schemas/users.schema'
import type { UpdateUserInput } from '@/modules/users/schemas/users.schema'
import type { UsersPaginationQuery } from '@/modules/users/schemas/users.schema'

type AccessActor = Pick<UserPayload, 'scope' | 'tenantId'>
type AccessContext =
  | { isPlatform: true; tenantId: null }
  | { isPlatform: false; tenantId: string }
type UserListItem = {
  id: string
  name: string
  email: string
  role: string
  status: string
  isVerified: boolean
  accountId: string | null
  tenantId: string
  createdAt: Date
  updatedAt: Date
}

@Injectable()
export class UsersService {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly tenancyService: TenancyService,
    private readonly hasherService: HasherService,
    private readonly envService: EnvService,
    private readonly cacheService: CacheService,
    private readonly messageBrokerService: MessageBrokerService,
    private readonly logger: LoggerService,
  ) {}

  async create(input: CreateUserInput) {
    const tenantId = this.requireTenantId()

    if (input.accountId) {
      await this.ensureAccountBelongsToTenant(input.accountId, tenantId)
    }

    const existingUser = await this.prismaService.user.findFirst({
      where: { email: input.email },
      select: { id: true },
    })

    if (existingUser) {
      this.logger.warn('UsersService.create conflict', {
        tenantId,
        email: input.email,
      })
      throw new AppHttpException(409, {
        code: 'USER_EMAIL_ALREADY_IN_USE',
        message: 'Já existe usuário com o e-mail informado.',
        details: { email: input.email },
      })
    }

    const passwordHash = await this.hasherService.hash(input.password)

    const createdUser = await this.prismaService.user.create({
      data: {
        name: input.name,
        email: input.email,
        passwordHash,
        role: input.role,
        status: input.status,
        isVerified: input.isVerified,
        accountId: input.accountId,
        tenantId,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        isVerified: true,
        accountId: true,
        tenantId: true,
        createdAt: true,
        updatedAt: true,
      },
    })

    this.logger.log('UsersService.create success', {
      tenantId,
      userId: createdUser.id,
      email: createdUser.email,
    })

    await this.invalidateUsersCache(createdUser.id)
    await this.messageBrokerService.publish('users.created', {
      id: createdUser.id,
      tenantId: createdUser.tenantId,
      email: createdUser.email,
      role: createdUser.role,
      status: createdUser.status,
      isVerified: createdUser.isVerified,
    })

    return createdUser
  }

  async findAll(query: UsersPaginationQuery, actor?: AccessActor) {
    const { tenantId, isPlatform } = this.getAccessContext(actor)
    const { page, limit, name, email, role, status, isVerified, accountId } =
      query
    const skip = (page - 1) * limit
    const insensitiveMode: Prisma.QueryMode = 'insensitive'
    const where = {
      ...(tenantId ? { tenantId } : {}),
      deletedAt: null,
      ...(name ? { name: { contains: name, mode: insensitiveMode } } : {}),
      ...(email ? { email: { contains: email, mode: insensitiveMode } } : {}),
      ...(role ? { role } : {}),
      ...(status ? { status } : {}),
      ...(typeof isVerified === 'boolean' ? { isVerified } : {}),
      ...(accountId ? { accountId } : {}),
    }
    const listCacheKey = this.getUsersListCacheKey(query, tenantId, isPlatform)
    const cached = await this.cacheService.getJson<{
      users: UserListItem[]
      total: number
    }>(listCacheKey)

    if (cached) {
      this.logger.debug('UsersService.findAll cache hit', {
        scope: isPlatform ? 'platform' : 'tenant',
        tenantId: tenantId ?? null,
        page,
        limit,
      })
      return cached
    }

    const [total, users] = await this.prismaService.$transaction([
      this.prismaService.user.count({
        where,
      }),
      this.prismaService.user.findMany({
        where,
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          status: true,
          isVerified: true,
          accountId: true,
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

    this.logger.debug('UsersService.findAll', {
      scope: isPlatform ? 'platform' : 'tenant',
      tenantId: tenantId ?? null,
      page,
      limit,
      total,
      filters: { name, email, role, status, isVerified, accountId },
    })

    const payload = { users, total }
    await this.cacheService.setJson(
      listCacheKey,
      payload,
      this.getCacheTtlSeconds(),
    )

    return payload
  }

  async findById(id: string, actor?: AccessActor) {
    const { tenantId, isPlatform } = this.getAccessContext(actor)
    const itemCacheKey = this.getUserItemCacheKey(id, tenantId, isPlatform)
    const cached = await this.cacheService.getJson<{
      id: string
      name: string
      email: string
      role: string
      status: string
      isVerified: boolean
      accountId: string | null
      tenantId: string
      createdAt: Date
      updatedAt: Date
    }>(itemCacheKey)

    if (cached) {
      this.logger.debug('UsersService.findById cache hit', {
        scope: isPlatform ? 'platform' : 'tenant',
        tenantId: tenantId ?? null,
        userId: id,
      })
      return cached
    }

    const user = await this.prismaService.user.findFirst({
      where: {
        id,
        ...(tenantId ? { tenantId } : {}),
        deletedAt: null,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        isVerified: true,
        accountId: true,
        tenantId: true,
        createdAt: true,
        updatedAt: true,
      },
    })

    if (!user) {
      this.logger.warn('UsersService.findById not found', {
        scope: isPlatform ? 'platform' : 'tenant',
        tenantId: tenantId ?? null,
        userId: id,
      })
      throw new AppHttpException(404, {
        code: 'USER_NOT_FOUND',
        message: 'Usuário não encontrado.',
        details: { id },
      })
    }

    await this.cacheService.setJson(
      itemCacheKey,
      user,
      this.getCacheTtlSeconds(),
    )
    return user
  }

  async update(id: string, input: UpdateUserInput, actor?: AccessActor) {
    const { tenantId, isPlatform } = this.getAccessContext(actor)
    const existingUser = await this.prismaService.user.findFirst({
      where: {
        id,
        ...(tenantId ? { tenantId } : {}),
        deletedAt: null,
      },
      select: {
        id: true,
        email: true,
        tenantId: true,
      },
    })

    if (!existingUser) {
      this.logger.warn('UsersService.update not found', {
        scope: isPlatform ? 'platform' : 'tenant',
        tenantId: tenantId ?? null,
        userId: id,
      })
      throw new AppHttpException(404, {
        code: 'USER_NOT_FOUND',
        message: 'Usuário não encontrado.',
        details: { id },
      })
    }

    if (input.email && input.email !== existingUser.email) {
      const emailInUse = await this.prismaService.user.findFirst({
        where: {
          email: input.email,
          id: { not: id },
        },
        select: { id: true },
      })

      if (emailInUse) {
        this.logger.warn('UsersService.update conflict', {
          tenantId: existingUser.tenantId,
          email: input.email,
          userId: id,
        })
        throw new AppHttpException(409, {
          code: 'USER_EMAIL_ALREADY_IN_USE',
          message: 'Já existe usuário com o e-mail informado.',
          details: { email: input.email },
        })
      }
    }

    if (input.accountId) {
      await this.ensureAccountBelongsToTenant(
        input.accountId,
        existingUser.tenantId,
      )
    }

    const passwordHashValue = input.password
      ? await this.hasherService.hash(input.password)
      : null

    const updateData = {
      ...('name' in input ? { name: input.name } : {}),
      ...('email' in input ? { email: input.email } : {}),
      ...(passwordHashValue ? { passwordHash: passwordHashValue } : {}),
      ...('role' in input ? { role: input.role } : {}),
      ...('status' in input ? { status: input.status } : {}),
      ...('isVerified' in input ? { isVerified: input.isVerified } : {}),
      ...('accountId' in input ? { accountId: input.accountId } : {}),
    }

    const updatedUser = await this.prismaService.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        isVerified: true,
        accountId: true,
        tenantId: true,
        createdAt: true,
        updatedAt: true,
      },
    })

    this.logger.log('UsersService.update success', {
      scope: isPlatform ? 'platform' : 'tenant',
      tenantId: existingUser.tenantId,
      userId: updatedUser.id,
    })

    await this.invalidateUsersCache(updatedUser.id)
    await this.messageBrokerService.publish('users.updated', {
      id: updatedUser.id,
      tenantId: updatedUser.tenantId,
      email: updatedUser.email,
      role: updatedUser.role,
      status: updatedUser.status,
      isVerified: updatedUser.isVerified,
    })

    return updatedUser
  }

  async delete(id: string, actor?: AccessActor) {
    const { tenantId, isPlatform } = this.getAccessContext(actor)
    const existingUser = await this.prismaService.user.findFirst({
      where: {
        id,
        ...(tenantId ? { tenantId } : {}),
        deletedAt: null,
      },
      select: {
        id: true,
        tenantId: true,
      },
    })

    if (!existingUser) {
      this.logger.warn('UsersService.delete not found', {
        scope: isPlatform ? 'platform' : 'tenant',
        tenantId: tenantId ?? null,
        userId: id,
      })
      throw new AppHttpException(404, {
        code: 'USER_NOT_FOUND',
        message: 'Usuário não encontrado.',
        details: { id },
      })
    }

    await this.prismaService.user.update({
      where: { id },
      data: { deletedAt: new Date() },
      select: { id: true },
    })

    this.logger.log('UsersService.delete success', {
      scope: isPlatform ? 'platform' : 'tenant',
      tenantId: existingUser.tenantId,
      userId: id,
    })

    await this.invalidateUsersCache(id)
    await this.messageBrokerService.publish('users.deleted', {
      id,
      tenantId: existingUser.tenantId,
    })
  }

  private requireTenantId() {
    const tenantId = this.tenancyService.getTenantId()

    if (!tenantId) {
      this.logger.warn('UsersService.tenantContextRequired')
      throw new AppHttpException(403, {
        code: 'TENANT_CONTEXT_REQUIRED',
        message: 'Esta operação exige contexto de tenant.',
      })
    }

    return tenantId
  }

  private getAccessContext(actor?: AccessActor): AccessContext {
    if (actor?.scope === 'platform') {
      return { isPlatform: true, tenantId: null }
    }

    if (actor?.scope === 'tenant') {
      if (!actor.tenantId) {
        this.logger.warn('UsersService.actorTenantContextRequired')
        throw new AppHttpException(403, {
          code: 'TENANT_CONTEXT_REQUIRED',
          message: 'Esta operação exige contexto de tenant.',
        })
      }

      return { isPlatform: false, tenantId: actor.tenantId }
    }

    const context = this.tenancyService.getContext()

    if (context.isPlatform) {
      return { isPlatform: true, tenantId: null }
    }

    return { isPlatform: false, tenantId: this.requireTenantId() }
  }

  private async ensureAccountBelongsToTenant(
    accountId: string,
    tenantId: string | null,
  ) {
    if (!tenantId) {
      throw new AppHttpException(400, {
        code: 'INVALID_ACCOUNT_ID',
        message: 'A conta informada não pertence ao tenant.',
        details: { accountId },
      })
    }

    const account = await this.prismaService.account.findFirst({
      where: {
        id: accountId,
        tenantId,
        deletedAt: null,
      },
      select: { id: true },
    })

    if (!account) {
      this.logger.warn('UsersService.invalidAccountId', { tenantId, accountId })
      throw new AppHttpException(400, {
        code: 'INVALID_ACCOUNT_ID',
        message: 'A conta informada não pertence ao tenant.',
        details: { accountId },
      })
    }
  }

  private getCacheTtlSeconds() {
    return this.envService.get('REDIS_CACHE_TTL_SECONDS')
  }

  private getUsersListCacheKey(
    query: UsersPaginationQuery,
    tenantId: string | null,
    isPlatform: boolean,
  ) {
    const scopeKey = isPlatform ? 'platform' : `tenant:${tenantId}`
    return `users:list:${scopeKey}:${JSON.stringify(query)}`
  }

  private getUserItemCacheKey(
    userId: string,
    tenantId: string | null,
    isPlatform: boolean,
  ) {
    const scopeKey = isPlatform ? 'platform' : `tenant:${tenantId}`
    return `users:item:${userId}:scope:${scopeKey}`
  }

  private async invalidateUsersCache(userId: string) {
    await this.cacheService.deleteByPrefix('users:list:')
    await this.cacheService.deleteByPrefix(`users:item:${userId}:`)
  }
}
