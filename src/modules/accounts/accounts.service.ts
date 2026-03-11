import { Injectable } from '@nestjs/common'

import { AppHttpException } from '@/common/errors/app-http.exception'
import type { AccountsPaginationQuery } from '@/modules/accounts/schemas/accounts.schema'
import type { CreateAccountInput } from '@/modules/accounts/schemas/accounts.schema'
import type { RejectAccountInput } from '@/modules/accounts/schemas/accounts.schema'
import type { UpdateAccountInput } from '@/modules/accounts/schemas/accounts.schema'
import type { UserPayload } from '@/modules/auth/strategies/jwt.strategy'
import { CacheService } from '@/modules/cache/cache.service'
import { EnvService } from '@/modules/env/env.service'
import { LoggerService } from '@/modules/logger/logger.service'
import { MessageBrokerService } from '@/modules/message-broker/message-broker.service'
import { PrismaService } from '@/modules/prisma/prisma.service'
import { TenancyService } from '@/modules/tenancy/tenancy.service'

type AccessActor = Pick<UserPayload, 'scope' | 'tenantId' | 'roles' | 'sub'>

@Injectable()
export class AccountsService {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly tenancyService: TenancyService,
    private readonly envService: EnvService,
    private readonly cacheService: CacheService,
    private readonly messageBrokerService: MessageBrokerService,
    private readonly logger: LoggerService,
  ) {}

  async create(input: CreateAccountInput) {
    const tenantId = this.requireTenantId()

    const existingAccount = await this.prismaService.account.findFirst({
      where: {
        tenantId,
        accountNumber: input.accountNumber,
      },
      select: { id: true },
    })

    if (existingAccount) {
      this.logger.warn('AccountsService.create conflict', {
        tenantId,
        accountNumber: input.accountNumber,
      })
      throw new AppHttpException(409, {
        code: 'ACCOUNT_NUMBER_ALREADY_IN_USE',
        message: 'Já existe conta com o número informado neste tenant.',
        details: { accountNumber: input.accountNumber },
      })
    }

    const createdAccount = await this.prismaService.account.create({
      data: {
        ...input,
        status: 'INACTIVE',
        onboardingStatus: 'PENDING_APPROVAL',
        tenantId,
      },
      select: {
        id: true,
        name: true,
        document: true,
        personType: true,
        status: true,
        onboardingStatus: true,
        kind: true,
        accountNumber: true,
        contactEmail: true,
        phoneNumber: true,
        tenantId: true,
        createdAt: true,
        updatedAt: true,
      },
    })

    this.logger.log('AccountsService.create success', {
      tenantId,
      accountId: createdAccount.id,
      accountNumber: createdAccount.accountNumber,
    })

    await this.invalidateAccountsCache(createdAccount.id)
    await this.messageBrokerService.publish('accounts.created', {
      id: createdAccount.id,
      tenantId: createdAccount.tenantId,
      accountNumber: createdAccount.accountNumber,
      status: createdAccount.status,
      onboardingStatus: createdAccount.onboardingStatus,
      kind: createdAccount.kind,
    })

    return createdAccount
  }

  async findAll(query: AccountsPaginationQuery, actor?: AccessActor) {
    const { tenantId, isPlatform } = this.getAccessContext(actor)
    const {
      page,
      limit,
      name,
      document,
      personType,
      status,
      kind,
      accountNumber,
      contactEmail,
      phoneNumber,
    } = query
    const skip = (page - 1) * limit
    const where = {
      ...(tenantId ? { tenantId } : {}),
      deletedAt: null,
      ...(name
        ? { name: { contains: name, mode: 'insensitive' as const } }
        : {}),
      ...(document ? { document: { contains: document } } : {}),
      ...(personType ? { personType } : {}),
      ...(status ? { status } : {}),
      ...(kind ? { kind } : {}),
      ...(accountNumber ? { accountNumber: { contains: accountNumber } } : {}),
      ...(contactEmail
        ? {
            contactEmail: {
              contains: contactEmail,
              mode: 'insensitive' as const,
            },
          }
        : {}),
      ...(phoneNumber ? { phoneNumber: { contains: phoneNumber } } : {}),
    }
    const listCacheKey = this.getAccountsListCacheKey(
      query,
      tenantId,
      isPlatform,
    )
    const cached = await this.cacheService.getJson<{
      accounts: unknown[]
      total: number
    }>(listCacheKey)

    if (cached) {
      this.logger.debug('AccountsService.findAll cache hit', {
        scope: isPlatform ? 'platform' : 'tenant',
        tenantId: tenantId ?? null,
        page,
        limit,
      })
      return cached
    }

    const [total, accounts] = await this.prismaService.$transaction([
      this.prismaService.account.count({
        where,
      }),
      this.prismaService.account.findMany({
        where,
        select: {
          id: true,
          name: true,
          document: true,
          personType: true,
          status: true,
          onboardingStatus: true,
          kind: true,
          accountNumber: true,
          contactEmail: true,
          phoneNumber: true,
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

    this.logger.debug('AccountsService.findAll', {
      scope: isPlatform ? 'platform' : 'tenant',
      tenantId: tenantId ?? null,
      page,
      limit,
      total,
      filters: {
        name,
        document,
        personType,
        status,
        kind,
        accountNumber,
        contactEmail,
        phoneNumber,
      },
    })

    const payload = { accounts, total }
    await this.cacheService.setJson(
      listCacheKey,
      payload,
      this.getCacheTtlSeconds(),
    )

    return payload
  }

  async findById(id: string, actor?: AccessActor) {
    const { tenantId, isPlatform } = this.getAccessContext(actor)
    const itemCacheKey = this.getAccountItemCacheKey(id, tenantId, isPlatform)
    const cached =
      await this.cacheService.getJson<Record<string, unknown>>(itemCacheKey)

    if (cached) {
      this.logger.debug('AccountsService.findById cache hit', {
        scope: isPlatform ? 'platform' : 'tenant',
        tenantId: tenantId ?? null,
        accountId: id,
      })
      return cached
    }

    const account = await this.prismaService.account.findFirst({
      where: {
        id,
        ...(tenantId ? { tenantId } : {}),
        deletedAt: null,
      },
      select: {
        id: true,
        name: true,
        legalName: true,
        tradingName: true,
        socialName: true,
        motherName: true,
        birthDate: true,
        document: true,
        personType: true,
        status: true,
        onboardingStatus: true,
        kind: true,
        accountNumber: true,
        accountNumberDv: true,
        contactEmail: true,
        phoneNumber: true,
        isPoliticallyExposedPerson: true,
        tenantId: true,
        createdAt: true,
        updatedAt: true,
      },
    })

    if (!account) {
      this.logger.warn('AccountsService.findById not found', {
        scope: isPlatform ? 'platform' : 'tenant',
        tenantId: tenantId ?? null,
        accountId: id,
      })
      throw new AppHttpException(404, {
        code: 'ACCOUNT_NOT_FOUND',
        message: 'Conta não encontrada.',
        details: { id },
      })
    }

    await this.cacheService.setJson(
      itemCacheKey,
      account,
      this.getCacheTtlSeconds(),
    )

    return account
  }

  async update(id: string, input: UpdateAccountInput, actor?: AccessActor) {
    const { tenantId, isPlatform } = this.getAccessContext(actor)
    const existingAccount = await this.prismaService.account.findFirst({
      where: {
        id,
        ...(tenantId ? { tenantId } : {}),
        deletedAt: null,
      },
      select: {
        id: true,
        tenantId: true,
        accountNumber: true,
      },
    })

    if (!existingAccount) {
      this.logger.warn('AccountsService.update not found', {
        scope: isPlatform ? 'platform' : 'tenant',
        tenantId: tenantId ?? null,
        accountId: id,
      })
      throw new AppHttpException(404, {
        code: 'ACCOUNT_NOT_FOUND',
        message: 'Conta não encontrada.',
        details: { id },
      })
    }

    if (
      input.accountNumber &&
      input.accountNumber !== existingAccount.accountNumber
    ) {
      const accountNumberInUse = await this.prismaService.account.findFirst({
        where: {
          tenantId: existingAccount.tenantId,
          accountNumber: input.accountNumber,
          id: { not: id },
          deletedAt: null,
        },
        select: { id: true },
      })

      if (accountNumberInUse) {
        this.logger.warn('AccountsService.update conflict', {
          tenantId: existingAccount.tenantId,
          accountNumber: input.accountNumber,
          accountId: id,
        })
        throw new AppHttpException(409, {
          code: 'ACCOUNT_NUMBER_ALREADY_IN_USE',
          message: 'Já existe conta com o número informado neste tenant.',
          details: { accountNumber: input.accountNumber },
        })
      }
    }

    const updatedAccount = await this.prismaService.account.update({
      where: { id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.legalName !== undefined
          ? { legalName: input.legalName }
          : {}),
        ...(input.tradingName !== undefined
          ? { tradingName: input.tradingName }
          : {}),
        ...(input.document !== undefined ? { document: input.document } : {}),
        ...(input.personType !== undefined
          ? { personType: input.personType }
          : {}),
        ...(input.kind !== undefined ? { kind: input.kind } : {}),
        ...(input.accountNumber !== undefined
          ? { accountNumber: input.accountNumber }
          : {}),
        ...(input.accountNumberDv !== undefined
          ? { accountNumberDv: input.accountNumberDv }
          : {}),
        ...(input.phoneNumber !== undefined
          ? { phoneNumber: input.phoneNumber }
          : {}),
        ...(input.contactEmail !== undefined
          ? { contactEmail: input.contactEmail }
          : {}),
        ...(input.socialName !== undefined
          ? { socialName: input.socialName }
          : {}),
        ...(input.motherName !== undefined
          ? { motherName: input.motherName }
          : {}),
        ...(input.birthDate !== undefined
          ? { birthDate: input.birthDate }
          : {}),
        ...(input.isPoliticallyExposedPerson !== undefined
          ? { isPoliticallyExposedPerson: input.isPoliticallyExposedPerson }
          : {}),
      },
      select: {
        id: true,
        name: true,
        document: true,
        personType: true,
        status: true,
        onboardingStatus: true,
        kind: true,
        accountNumber: true,
        contactEmail: true,
        phoneNumber: true,
        tenantId: true,
        createdAt: true,
        updatedAt: true,
      },
    })

    this.logger.log('AccountsService.update success', {
      scope: isPlatform ? 'platform' : 'tenant',
      tenantId: existingAccount.tenantId,
      accountId: updatedAccount.id,
    })

    await this.invalidateAccountsCache(updatedAccount.id)
    await this.messageBrokerService.publish('accounts.updated', {
      id: updatedAccount.id,
      tenantId: updatedAccount.tenantId,
      accountNumber: updatedAccount.accountNumber,
      status: updatedAccount.status,
      onboardingStatus: updatedAccount.onboardingStatus,
      kind: updatedAccount.kind,
    })

    return updatedAccount
  }

  async assignPartnership(id: string, actor?: AccessActor) {
    return this.update(id, { kind: 'PARTNER' }, actor)
  }

  async removePartnership(id: string, actor?: AccessActor) {
    return this.update(id, { kind: 'STANDARD' }, actor)
  }

  async block(id: string, actor: AccessActor) {
    this.ensureApprovalActor(actor)

    const account = await this.prismaService.account.findFirst({
      where: {
        id,
        ...(actor.scope === 'tenant' ? { tenantId: actor.tenantId } : {}),
        deletedAt: null,
      },
      select: {
        id: true,
        tenantId: true,
        accountNumber: true,
        status: true,
        onboardingStatus: true,
        kind: true,
      },
    })

    if (!account) {
      throw new AppHttpException(404, {
        code: 'ACCOUNT_NOT_FOUND',
        message: 'Conta não encontrada.',
        details: { id },
      })
    }

    if (account.status !== 'ACTIVE') {
      throw new AppHttpException(409, {
        code: 'ACCOUNT_NOT_BLOCKABLE',
        message: 'Apenas contas ativas podem ser bloqueadas.',
        details: {
          id,
          status: account.status,
          onboardingStatus: account.onboardingStatus,
        },
      })
    }

    const blocked = await this.prismaService.account.update({
      where: { id },
      data: {
        status: 'BLOCKED',
      },
      select: {
        id: true,
        name: true,
        document: true,
        personType: true,
        status: true,
        onboardingStatus: true,
        kind: true,
        accountNumber: true,
        contactEmail: true,
        phoneNumber: true,
        tenantId: true,
        createdAt: true,
        updatedAt: true,
      },
    })

    await this.invalidateAccountsCache(id)
    await this.messageBrokerService.publish('accounts.updated', {
      id: blocked.id,
      tenantId: blocked.tenantId,
      accountNumber: blocked.accountNumber,
      status: blocked.status,
      onboardingStatus: blocked.onboardingStatus,
      kind: blocked.kind,
    })

    return blocked
  }

  async approve(id: string, actor: AccessActor) {
    this.ensureApprovalActor(actor)

    const account = await this.prismaService.account.findFirst({
      where: {
        id,
        ...(actor.scope === 'tenant' ? { tenantId: actor.tenantId } : {}),
        deletedAt: null,
      },
      select: {
        id: true,
        tenantId: true,
        status: true,
        onboardingStatus: true,
      },
    })

    if (!account) {
      throw new AppHttpException(404, {
        code: 'ACCOUNT_NOT_FOUND',
        message: 'Conta não encontrada.',
        details: { id },
      })
    }

    if (account.onboardingStatus === 'REJECTED') {
      throw new AppHttpException(409, {
        code: 'ACCOUNT_WORKFLOW_REJECTED',
        message: 'Conta recusada não pode ser aprovada sem nova submissão.',
        details: { id },
      })
    }

    if (
      account.onboardingStatus === 'APPROVED' &&
      account.status === 'ACTIVE'
    ) {
      throw new AppHttpException(409, {
        code: 'ACCOUNT_ALREADY_APPROVED',
        message: 'Conta já aprovada e ativa.',
        details: { id },
      })
    }

    if (actor.scope === 'tenant') {
      if (
        account.status !== 'INACTIVE' ||
        account.onboardingStatus !== 'PENDING_APPROVAL'
      ) {
        throw new AppHttpException(409, {
          code: 'ACCOUNT_NOT_PENDING_TENANT_APPROVAL',
          message: 'Conta não está pendente da aprovação do admin do tenant.',
          details: {
            id,
            status: account.status,
            onboardingStatus: account.onboardingStatus,
          },
        })
      }

      const tenantApproved = await this.prismaService.account.update({
        where: { id },
        data: {
          status: 'SUSPENDED',
          onboardingStatus: 'PENDING_APPROVAL',
        },
        select: {
          id: true,
          tenantId: true,
          status: true,
          onboardingStatus: true,
          updatedAt: true,
        },
      })

      await this.invalidateAccountsCache(id)
      await this.messageBrokerService.publish(
        'accounts.approval.tenant-approved',
        {
          id: tenantApproved.id,
          tenantId: tenantApproved.tenantId,
          status: tenantApproved.status,
          onboardingStatus: tenantApproved.onboardingStatus,
          approvedByUserId: actor.sub ?? null,
          approvedByScope: actor.scope,
        },
      )

      return tenantApproved
    }

    if (
      account.status !== 'SUSPENDED' ||
      account.onboardingStatus !== 'PENDING_APPROVAL'
    ) {
      throw new AppHttpException(409, {
        code: 'ACCOUNT_NOT_PENDING_PLATFORM_APPROVAL',
        message:
          'Conta só pode ser aprovada pelo admin da plataforma após aprovação do tenant.',
        details: {
          id,
          status: account.status,
          onboardingStatus: account.onboardingStatus,
        },
      })
    }

    const platformApproved = await this.prismaService.account.update({
      where: { id },
      data: {
        status: 'ACTIVE',
        onboardingStatus: 'APPROVED',
      },
      select: {
        id: true,
        tenantId: true,
        status: true,
        onboardingStatus: true,
        updatedAt: true,
      },
    })

    await this.invalidateAccountsCache(id)
    await this.messageBrokerService.publish(
      'accounts.approval.platform-approved',
      {
        id: platformApproved.id,
        tenantId: platformApproved.tenantId,
        status: platformApproved.status,
        onboardingStatus: platformApproved.onboardingStatus,
        approvedByUserId: actor.sub ?? null,
        approvedByScope: actor.scope,
      },
    )

    return platformApproved
  }

  async reject(id: string, input: RejectAccountInput, actor: AccessActor) {
    this.ensureApprovalActor(actor)

    const account = await this.prismaService.account.findFirst({
      where: {
        id,
        ...(actor.scope === 'tenant' ? { tenantId: actor.tenantId } : {}),
        deletedAt: null,
      },
      select: {
        id: true,
        tenantId: true,
        status: true,
        onboardingStatus: true,
      },
    })

    if (!account) {
      throw new AppHttpException(404, {
        code: 'ACCOUNT_NOT_FOUND',
        message: 'Conta não encontrada.',
        details: { id },
      })
    }

    if (
      account.onboardingStatus === 'APPROVED' &&
      account.status === 'ACTIVE'
    ) {
      throw new AppHttpException(409, {
        code: 'ACCOUNT_ALREADY_ACTIVE',
        message: 'Conta ativa não pode ser recusada por este workflow.',
        details: { id },
      })
    }

    const rejected = await this.prismaService.account.update({
      where: { id },
      data: {
        status: 'INACTIVE',
        onboardingStatus: 'REJECTED',
      },
      select: {
        id: true,
        tenantId: true,
        status: true,
        onboardingStatus: true,
        updatedAt: true,
      },
    })

    await this.invalidateAccountsCache(id)
    await this.messageBrokerService.publish('accounts.approval.rejected', {
      id: rejected.id,
      tenantId: rejected.tenantId,
      status: rejected.status,
      onboardingStatus: rejected.onboardingStatus,
      rejectedByUserId: actor.sub ?? null,
      rejectedByScope: actor.scope,
      reason: input.reason,
    })

    return rejected
  }

  async delete(id: string, actor?: AccessActor) {
    const { tenantId, isPlatform } = this.getAccessContext(actor)
    const existingAccount = await this.prismaService.account.findFirst({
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

    if (!existingAccount) {
      this.logger.warn('AccountsService.delete not found', {
        scope: isPlatform ? 'platform' : 'tenant',
        tenantId: tenantId ?? null,
        accountId: id,
      })
      throw new AppHttpException(404, {
        code: 'ACCOUNT_NOT_FOUND',
        message: 'Conta não encontrada.',
        details: { id },
      })
    }

    await this.prismaService.account.update({
      where: { id },
      data: { deletedAt: new Date() },
      select: { id: true },
    })

    this.logger.log('AccountsService.delete success', {
      scope: isPlatform ? 'platform' : 'tenant',
      tenantId: existingAccount.tenantId,
      accountId: id,
    })

    await this.invalidateAccountsCache(id)
    await this.messageBrokerService.publish('accounts.deleted', {
      id,
      tenantId: existingAccount.tenantId,
    })
  }

  private requireTenantId() {
    const tenantId = this.tenancyService.getTenantId()

    if (!tenantId) {
      this.logger.warn('AccountsService.tenantContextRequired')
      throw new AppHttpException(403, {
        code: 'TENANT_CONTEXT_REQUIRED',
        message: 'Esta operação exige contexto de tenant.',
      })
    }

    return tenantId
  }

  private getAccessContext(actor?: AccessActor) {
    if (actor?.scope === 'platform') {
      return { isPlatform: true as const, tenantId: null }
    }

    if (actor?.scope === 'tenant') {
      if (!actor.tenantId) {
        this.logger.warn('AccountsService.actorTenantContextRequired')
        throw new AppHttpException(403, {
          code: 'TENANT_CONTEXT_REQUIRED',
          message: 'Esta operação exige contexto de tenant.',
        })
      }

      return { isPlatform: false as const, tenantId: actor.tenantId }
    }

    const context = this.tenancyService.getContext()

    if (context.isPlatform) {
      return { isPlatform: true as const, tenantId: null }
    }

    return { isPlatform: false as const, tenantId: this.requireTenantId() }
  }

  private ensureApprovalActor(actor: AccessActor) {
    const isAdmin = actor.roles?.includes('ADMIN')
    const isAllowedScope =
      actor.scope === 'tenant' || actor.scope === 'platform'

    if (!isAdmin || !isAllowedScope) {
      throw new AppHttpException(403, {
        code: 'INSUFFICIENT_ROLE_SCOPE',
        message: 'Aprovação de conta permitida apenas para admin.',
      })
    }

    if (actor.scope === 'tenant' && !actor.tenantId) {
      throw new AppHttpException(403, {
        code: 'TENANT_CONTEXT_REQUIRED',
        message: 'Esta operação exige contexto de tenant.',
      })
    }
  }

  private getCacheTtlSeconds() {
    return this.envService.get('REDIS_CACHE_TTL_SECONDS')
  }

  private getAccountsListCacheKey(
    query: AccountsPaginationQuery,
    tenantId: string | null,
    isPlatform: boolean,
  ) {
    const scopeKey = isPlatform ? 'platform' : `tenant:${tenantId}`
    return `accounts:list:${scopeKey}:${JSON.stringify(query)}`
  }

  private getAccountItemCacheKey(
    accountId: string,
    tenantId: string | null,
    isPlatform: boolean,
  ) {
    const scopeKey = isPlatform ? 'platform' : `tenant:${tenantId}`
    return `accounts:item:${accountId}:scope:${scopeKey}`
  }

  private async invalidateAccountsCache(accountId: string) {
    await this.cacheService.deleteByPrefix('accounts:list:')
    await this.cacheService.deleteByPrefix(`accounts:item:${accountId}:`)
  }
}
