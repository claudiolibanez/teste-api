import { Injectable } from '@nestjs/common'

import { AppHttpException } from '@/common/errors/app-http.exception'
import { Prisma } from '@/generated/prisma/client'
import type { UserPayload } from '@/modules/auth/strategies/jwt.strategy'
import { BaseComissionsService } from '@/modules/base-comissions/base-comissions.service'
import type {
  CreateComissionPlanInput,
  CreateComissionPolicyInput,
  ListComissionPoliciesQuery,
  RejectComissionPolicyInput,
  ResolveEffectiveComissionPolicyQuery,
  SetDefaultComissionPlanInput,
  UpdateComissionPlanInput,
  UpdateComissionPolicyInput,
} from '@/modules/comissions/schemas/comissions.schema'
import { LoggerService } from '@/modules/logger/logger.service'
import { MessageBrokerService } from '@/modules/message-broker/message-broker.service'
import { PrismaService } from '@/modules/prisma/prisma.service'
import { TenancyService } from '@/modules/tenancy/tenancy.service'

@Injectable()
export class ComissionsService {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly tenancyService: TenancyService,
    private readonly baseComissionsService: BaseComissionsService,
    private readonly messageBrokerService: MessageBrokerService,
    private readonly logger: LoggerService,
  ) {}

  async createPlan(input: CreateComissionPlanInput, actor: UserPayload) {
    this.ensurePlatformAdmin(actor)
    const tenantId = this.resolveTargetTenantId(actor, input.tenantId)

    const existing = await this.prismaService.commissionPlan.findFirst({
      where: { tenantId, name: input.name },
      select: { id: true },
    })

    if (existing) {
      throw new AppHttpException(409, {
        code: 'COMISSION_PLAN_NAME_ALREADY_IN_USE',
        message: 'Já existe um plano de comissão com esse nome.',
        details: { name: input.name },
      })
    }

    const created = await this.prismaService.commissionPlan.create({
      data: {
        tenantId,
        name: input.name,
        description: input.description,
        active: input.active ?? true,
        validFrom: input.validFrom ?? new Date(),
        validTo: input.validTo,
      },
      select: {
        id: true,
        name: true,
        description: true,
        active: true,
        validFrom: true,
        validTo: true,
        tenantId: true,
        createdAt: true,
        updatedAt: true,
      },
    })

    await this.messageBrokerService.publish('comissions.plan.created', {
      actorId: actor.sub,
      actorScope: actor.scope,
      tenantId,
      comissionPlanId: created.id,
      name: created.name,
    })

    return created
  }

  async listPlans(actor: UserPayload, tenantIdInput?: string) {
    const tenantId = this.resolveTargetTenantId(actor, tenantIdInput)

    return this.prismaService.commissionPlan.findMany({
      where: { tenantId },
      select: {
        id: true,
        name: true,
        description: true,
        active: true,
        validFrom: true,
        validTo: true,
        tenantId: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: [{ active: 'desc' }, { createdAt: 'desc' }],
    })
  }

  async getPlanById(id: string, actor: UserPayload, tenantIdInput?: string) {
    const tenantId = this.resolveTargetTenantId(actor, tenantIdInput)

    const comissionPlan = await this.prismaService.commissionPlan.findFirst({
      where: { id, tenantId },
      select: {
        id: true,
        name: true,
        description: true,
        active: true,
        validFrom: true,
        validTo: true,
        tenantId: true,
        createdAt: true,
        updatedAt: true,
      },
    })

    if (!comissionPlan) {
      throw new AppHttpException(404, {
        code: 'COMISSION_PLAN_NOT_FOUND',
        message: 'Plano de comissão não encontrado.',
        details: { id },
      })
    }

    return comissionPlan
  }

  async updatePlan(
    id: string,
    input: UpdateComissionPlanInput,
    actor: UserPayload,
  ) {
    this.ensurePlatformAdmin(actor)
    const tenantId = this.resolveTargetTenantId(actor, input.tenantId)

    const existing = await this.prismaService.commissionPlan.findFirst({
      where: { id, tenantId },
      select: { id: true, name: true },
    })

    if (!existing) {
      throw new AppHttpException(404, {
        code: 'COMISSION_PLAN_NOT_FOUND',
        message: 'Plano de comissão não encontrado.',
        details: { id },
      })
    }

    if (input.name && input.name !== existing.name) {
      const duplicatedName = await this.prismaService.commissionPlan.findFirst({
        where: {
          tenantId,
          name: input.name,
          id: { not: id },
        },
        select: { id: true },
      })

      if (duplicatedName) {
        throw new AppHttpException(409, {
          code: 'COMISSION_PLAN_NAME_ALREADY_IN_USE',
          message: 'Já existe um plano de comissão com esse nome.',
          details: { name: input.name },
        })
      }
    }

    const commissionPlanData: Prisma.CommissionPlanUpdateInput = {}
    if ('name' in input) commissionPlanData.name = input.name
    if ('description' in input) {
      commissionPlanData.description = input.description
    }
    if ('active' in input) commissionPlanData.active = input.active
    if ('validFrom' in input) commissionPlanData.validFrom = input.validFrom
    if ('validTo' in input) commissionPlanData.validTo = input.validTo

    const updated = await this.prismaService.commissionPlan.update({
      where: { id },
      data: commissionPlanData,
      select: {
        id: true,
        name: true,
        description: true,
        active: true,
        validFrom: true,
        validTo: true,
        tenantId: true,
        createdAt: true,
        updatedAt: true,
      },
    })

    await this.messageBrokerService.publish('comissions.plan.updated', {
      actorId: actor.sub,
      actorScope: actor.scope,
      tenantId,
      comissionPlanId: updated.id,
    })

    return updated
  }

  async createPolicy(input: CreateComissionPolicyInput, actor: UserPayload) {
    const tenantId = this.resolveTargetTenantId(actor, input.tenantId)
    this.assertActorCanManagePolicy(actor, input.accountId)

    if (input.planId) {
      await this.ensurePlanBelongsToTenant(input.planId, tenantId)
    }

    if (input.accountId) {
      await this.ensureAccountBelongsToTenant(input.accountId, tenantId)
    }

    const isPlatform = actor.scope === 'platform'

    const policy = await this.prismaService.commissionPolicy.create({
      data: {
        tenantId,
        method: input.method,
        appliesTo: input.appliesTo,
        base: input.base,
        percentBps: input.percentBps,
        fixedAmount: this.toDecimal(input.fixedAmount),
        minCommission: this.toDecimal(input.minCommission),
        maxCommission: this.toDecimal(input.maxCommission),
        currency: input.currency,
        validFrom: input.validFrom ?? new Date(),
        validTo: input.validTo,
        active: isPlatform ? (input.active ?? true) : false,
        planId: input.planId,
        accountId: input.accountId,
      },
      select: {
        id: true,
        method: true,
        appliesTo: true,
        base: true,
        percentBps: true,
        fixedAmount: true,
        minCommission: true,
        maxCommission: true,
        currency: true,
        validFrom: true,
        validTo: true,
        active: true,
        planId: true,
        accountId: true,
        tenantId: true,
        createdAt: true,
        updatedAt: true,
      },
    })

    await this.messageBrokerService.publish(
      isPlatform
        ? 'comissions.policy.approved'
        : 'comissions.policy.approval_requested',
      {
        actorId: actor.sub,
        actorScope: actor.scope,
        tenantId,
        comissionPolicyId: policy.id,
      },
    )

    return policy
  }

  async listPolicies(query: ListComissionPoliciesQuery, actor: UserPayload) {
    const tenantId = this.resolveTargetTenantId(actor, query.tenantId)
    const {
      page,
      limit,
      method,
      appliesTo,
      base,
      currency,
      planId,
      accountId,
    } = query
    const skip = (page - 1) * limit

    const where = {
      tenantId,
      ...(method ? { method } : {}),
      ...(appliesTo ? { appliesTo } : {}),
      ...(base ? { base } : {}),
      ...(currency ? { currency } : {}),
      ...(planId ? { planId } : {}),
      ...(accountId ? { accountId } : {}),
      ...('active' in query ? { active: query.active } : {}),
    }

    const [total, policies] = await this.prismaService.$transaction([
      this.prismaService.commissionPolicy.count({ where }),
      this.prismaService.commissionPolicy.findMany({
        where,
        select: {
          id: true,
          method: true,
          appliesTo: true,
          base: true,
          percentBps: true,
          fixedAmount: true,
          minCommission: true,
          maxCommission: true,
          currency: true,
          validFrom: true,
          validTo: true,
          active: true,
          planId: true,
          accountId: true,
          tenantId: true,
          createdAt: true,
          updatedAt: true,
        },
        orderBy: [{ validFrom: 'desc' }, { createdAt: 'desc' }],
        skip,
        take: limit,
      }),
    ])

    return { policies, total }
  }

  async getPolicyById(id: string, actor: UserPayload, tenantIdInput?: string) {
    const tenantId = this.resolveTargetTenantId(actor, tenantIdInput)

    const policy = await this.prismaService.commissionPolicy.findFirst({
      where: { id, tenantId },
      select: {
        id: true,
        method: true,
        appliesTo: true,
        base: true,
        percentBps: true,
        fixedAmount: true,
        minCommission: true,
        maxCommission: true,
        currency: true,
        validFrom: true,
        validTo: true,
        active: true,
        planId: true,
        accountId: true,
        tenantId: true,
        createdAt: true,
        updatedAt: true,
      },
    })

    if (!policy) {
      throw new AppHttpException(404, {
        code: 'COMISSION_POLICY_NOT_FOUND',
        message: 'Política de comissão não encontrada.',
        details: { id },
      })
    }

    return policy
  }

  async updatePolicy(
    id: string,
    input: UpdateComissionPolicyInput,
    actor: UserPayload,
  ) {
    const tenantId = this.resolveTargetTenantId(actor, input.tenantId)

    const existing = await this.prismaService.commissionPolicy.findFirst({
      where: { id, tenantId },
      select: { id: true, accountId: true },
    })

    if (!existing) {
      throw new AppHttpException(404, {
        code: 'COMISSION_POLICY_NOT_FOUND',
        message: 'Política de comissão não encontrada.',
        details: { id },
      })
    }

    this.assertActorCanManagePolicy(
      actor,
      input.accountId ?? existing.accountId,
    )

    if (input.planId) {
      await this.ensurePlanBelongsToTenant(input.planId, tenantId)
    }

    if (input.accountId) {
      await this.ensureAccountBelongsToTenant(input.accountId, tenantId)
    }

    const isPlatform = actor.scope === 'platform'

    const commissionPolicyData: Prisma.CommissionPolicyUncheckedUpdateInput = {
      active: isPlatform ? (input.active ?? true) : false,
    }
    if ('method' in input) commissionPolicyData.method = input.method
    if ('appliesTo' in input) commissionPolicyData.appliesTo = input.appliesTo
    if ('base' in input) commissionPolicyData.base = input.base
    if ('percentBps' in input) {
      commissionPolicyData.percentBps = input.percentBps
    }
    if (input.fixedAmount !== undefined) {
      commissionPolicyData.fixedAmount = this.toDecimal(input.fixedAmount)
    }
    if (input.minCommission !== undefined) {
      commissionPolicyData.minCommission = this.toDecimal(input.minCommission)
    }
    if (input.maxCommission !== undefined) {
      commissionPolicyData.maxCommission = this.toDecimal(input.maxCommission)
    }
    if ('currency' in input) commissionPolicyData.currency = input.currency
    if ('validFrom' in input) commissionPolicyData.validFrom = input.validFrom
    if ('validTo' in input) commissionPolicyData.validTo = input.validTo
    if ('planId' in input) commissionPolicyData.planId = input.planId
    if ('accountId' in input) commissionPolicyData.accountId = input.accountId

    const updated = await this.prismaService.commissionPolicy.update({
      where: { id },
      data: commissionPolicyData,
      select: {
        id: true,
        method: true,
        appliesTo: true,
        base: true,
        percentBps: true,
        fixedAmount: true,
        minCommission: true,
        maxCommission: true,
        currency: true,
        validFrom: true,
        validTo: true,
        active: true,
        planId: true,
        accountId: true,
        tenantId: true,
        createdAt: true,
        updatedAt: true,
      },
    })

    await this.messageBrokerService.publish(
      isPlatform
        ? 'comissions.policy.approved'
        : 'comissions.policy.approval_requested',
      {
        actorId: actor.sub,
        actorScope: actor.scope,
        tenantId,
        comissionPolicyId: updated.id,
      },
    )

    return updated
  }

  async approvePolicy(id: string, actor: UserPayload, tenantIdInput?: string) {
    this.ensurePlatformAdmin(actor)
    const tenantId = this.resolveTargetTenantId(actor, tenantIdInput)

    const policy = await this.prismaService.commissionPolicy.findFirst({
      where: { id, tenantId },
      select: { id: true },
    })

    if (!policy) {
      throw new AppHttpException(404, {
        code: 'COMISSION_POLICY_NOT_FOUND',
        message: 'Política de comissão não encontrada.',
        details: { id },
      })
    }

    const approved = await this.prismaService.commissionPolicy.update({
      where: { id },
      data: {
        active: true,
      },
      select: {
        id: true,
        active: true,
      },
    })

    await this.messageBrokerService.publish('comissions.policy.approved', {
      actorId: actor.sub,
      actorScope: actor.scope,
      tenantId,
      comissionPolicyId: approved.id,
    })

    return approved
  }

  async rejectPolicy(
    id: string,
    input: RejectComissionPolicyInput,
    actor: UserPayload,
    tenantIdInput?: string,
  ) {
    this.ensurePlatformAdmin(actor)
    const tenantId = this.resolveTargetTenantId(actor, tenantIdInput)

    const policy = await this.prismaService.commissionPolicy.findFirst({
      where: { id, tenantId },
      select: { id: true },
    })

    if (!policy) {
      throw new AppHttpException(404, {
        code: 'COMISSION_POLICY_NOT_FOUND',
        message: 'Política de comissão não encontrada.',
        details: { id },
      })
    }

    const rejected = await this.prismaService.commissionPolicy.update({
      where: { id },
      data: {
        active: false,
      },
      select: {
        id: true,
        active: true,
      },
    })

    await this.messageBrokerService.publish('comissions.policy.rejected', {
      actorId: actor.sub,
      actorScope: actor.scope,
      tenantId,
      comissionPolicyId: rejected.id,
      reason: input.reason,
    })

    return rejected
  }

  async setDefaultPlan(
    input: SetDefaultComissionPlanInput,
    actor: UserPayload,
  ) {
    this.ensurePlatformAdmin(actor)
    const tenantId = this.resolveTargetTenantId(actor, input.tenantId)

    await this.ensurePlanBelongsToTenant(input.comissionPlanId, tenantId)

    const globalSettings = await this.prismaService.globalSettings.upsert({
      where: { tenantId },
      create: {
        tenantId,
        defaultCommissionPlanId: input.comissionPlanId,
      },
      update: {
        defaultCommissionPlanId: input.comissionPlanId,
      },
      select: {
        id: true,
        tenantId: true,
        defaultFeePlanId: true,
        defaultCommissionPlanId: true,
        updatedAt: true,
      },
    })

    await this.messageBrokerService.publish('comissions.default-plan.updated', {
      actorId: actor.sub,
      actorScope: actor.scope,
      tenantId,
      comissionPlanId: input.comissionPlanId,
    })

    return globalSettings
  }

  async resolveEffectivePolicy(
    query: ResolveEffectiveComissionPolicyQuery,
    actor: UserPayload,
  ) {
    const tenantId = this.resolveTargetTenantId(actor, query.tenantId)

    return this.baseComissionsService.resolvePolicyLayersByTenant({
      tenantId,
      accountId: query.accountId,
      method: query.method,
      appliesTo: query.appliesTo,
      currency: query.currency,
      occurredAt: query.at ?? new Date(),
    })
  }

  private resolveTargetTenantId(actor: UserPayload, inputTenantId?: string) {
    if (actor.scope === 'platform') {
      if (!inputTenantId) {
        throw new AppHttpException(400, {
          code: 'TENANT_ID_REQUIRED',
          message: 'tenantId é obrigatório para escopo platform.',
        })
      }

      return inputTenantId
    }

    const tenantId = this.tenancyService.getTenantId()

    if (!tenantId) {
      throw new AppHttpException(403, {
        code: 'TENANT_CONTEXT_REQUIRED',
        message: 'Esta operação exige contexto de tenant.',
      })
    }

    return tenantId
  }

  private ensurePlatformAdmin(actor: UserPayload) {
    if (actor.scope !== 'platform' || !actor.roles?.includes('ADMIN')) {
      throw new AppHttpException(403, {
        code: 'INSUFFICIENT_ROLE_SCOPE',
        message: 'Ação permitida apenas para admin de plataforma.',
      })
    }
  }

  private assertActorCanManagePolicy(
    actor: UserPayload,
    accountId?: string | null,
  ) {
    const isPlatformAdmin =
      actor.scope === 'platform' && actor.roles?.includes('ADMIN')
    const isTenantAdmin =
      actor.scope === 'tenant' && actor.roles?.includes('ADMIN')
    const isTenantManager =
      actor.scope === 'tenant' && actor.roles?.includes('MANAGER')

    if (isPlatformAdmin || isTenantAdmin) {
      return
    }

    if (isTenantManager && accountId) {
      return
    }

    throw new AppHttpException(403, {
      code: 'INSUFFICIENT_ROLE_SCOPE',
      message:
        'Manager pode alterar apenas política de comissão vinculada a account específica.',
    })
  }

  private async ensurePlanBelongsToTenant(planId: string, tenantId: string) {
    const plan = await this.prismaService.commissionPlan.findFirst({
      where: {
        id: planId,
        tenantId,
      },
      select: { id: true },
    })

    if (!plan) {
      throw new AppHttpException(404, {
        code: 'COMISSION_PLAN_NOT_FOUND',
        message: 'Plano de comissão não encontrado.',
        details: { planId },
      })
    }
  }

  private async ensureAccountBelongsToTenant(
    accountId: string,
    tenantId: string,
  ) {
    const account = await this.prismaService.account.findFirst({
      where: {
        id: accountId,
        tenantId,
        deletedAt: null,
      },
      select: { id: true },
    })

    if (!account) {
      throw new AppHttpException(404, {
        code: 'ACCOUNT_NOT_FOUND',
        message: 'Conta não encontrada.',
        details: { accountId },
      })
    }
  }

  private toDecimal(value: number) {
    return new Prisma.Decimal(value)
  }
}
