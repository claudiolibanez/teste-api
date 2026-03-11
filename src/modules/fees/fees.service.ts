import { Injectable } from '@nestjs/common'

import { AppHttpException } from '@/common/errors/app-http.exception'
import { Prisma } from '@/generated/prisma/client'
import type { UserPayload } from '@/modules/auth/strategies/jwt.strategy'
import { BaseFeesService } from '@/modules/base-fees/base-fees.service'
import type {
  CreateFeePlanInput,
  CreateFeePolicyInput,
  ListFeePoliciesQuery,
  RejectFeePolicyInput,
  ResolveEffectiveFeePolicyQuery,
  SetDefaultFeePlanInput,
  UpdateFeePlanInput,
  UpdateFeePolicyInput,
} from '@/modules/fees/schemas/fees.schema'
import { LoggerService } from '@/modules/logger/logger.service'
import { MessageBrokerService } from '@/modules/message-broker/message-broker.service'
import { PrismaService } from '@/modules/prisma/prisma.service'
import { TenancyService } from '@/modules/tenancy/tenancy.service'

@Injectable()
export class FeesService {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly tenancyService: TenancyService,
    private readonly baseFeesService: BaseFeesService,
    private readonly messageBrokerService: MessageBrokerService,
    private readonly logger: LoggerService,
  ) {}

  async createPlan(input: CreateFeePlanInput, actor: UserPayload) {
    this.ensurePlatformAdmin(actor)
    const tenantId = this.resolveTargetTenantId(actor, input.tenantId)

    const existing = await this.prismaService.feePlan.findFirst({
      where: { tenantId, name: input.name },
      select: { id: true },
    })

    if (existing) {
      throw new AppHttpException(409, {
        code: 'FEE_PLAN_NAME_ALREADY_IN_USE',
        message: 'Já existe um plano de taxas com esse nome.',
        details: { name: input.name },
      })
    }

    const created = await this.prismaService.feePlan.create({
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

    await this.messageBrokerService.publish('fees.plan.created', {
      actorId: actor.sub,
      actorScope: actor.scope,
      tenantId,
      feePlanId: created.id,
      name: created.name,
    })

    return created
  }

  async listPlans(actor: UserPayload, tenantIdInput?: string) {
    const tenantId = this.resolveTargetTenantId(actor, tenantIdInput)

    return this.prismaService.feePlan.findMany({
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

    const feePlan = await this.prismaService.feePlan.findFirst({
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

    if (!feePlan) {
      throw new AppHttpException(404, {
        code: 'FEE_PLAN_NOT_FOUND',
        message: 'Plano de taxas não encontrado.',
        details: { id },
      })
    }

    return feePlan
  }

  async updatePlan(id: string, input: UpdateFeePlanInput, actor: UserPayload) {
    this.ensurePlatformAdmin(actor)
    const tenantId = this.resolveTargetTenantId(actor, input.tenantId)

    const existing = await this.prismaService.feePlan.findFirst({
      where: { id, tenantId },
      select: { id: true, name: true },
    })

    if (!existing) {
      throw new AppHttpException(404, {
        code: 'FEE_PLAN_NOT_FOUND',
        message: 'Plano de taxas não encontrado.',
        details: { id },
      })
    }

    if (input.name && input.name !== existing.name) {
      const duplicatedName = await this.prismaService.feePlan.findFirst({
        where: {
          tenantId,
          name: input.name,
          id: { not: id },
        },
        select: { id: true },
      })

      if (duplicatedName) {
        throw new AppHttpException(409, {
          code: 'FEE_PLAN_NAME_ALREADY_IN_USE',
          message: 'Já existe um plano de taxas com esse nome.',
          details: { name: input.name },
        })
      }
    }

    const feePlanData: Prisma.FeePlanUpdateInput = {}
    if ('name' in input) feePlanData.name = input.name
    if ('description' in input) feePlanData.description = input.description
    if ('active' in input) feePlanData.active = input.active
    if ('validFrom' in input) feePlanData.validFrom = input.validFrom
    if ('validTo' in input) feePlanData.validTo = input.validTo

    const updated = await this.prismaService.feePlan.update({
      where: { id },
      data: feePlanData,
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

    await this.messageBrokerService.publish('fees.plan.updated', {
      actorId: actor.sub,
      actorScope: actor.scope,
      tenantId,
      feePlanId: updated.id,
    })

    return updated
  }

  async createPolicy(input: CreateFeePolicyInput, actor: UserPayload) {
    const tenantId = this.resolveTargetTenantId(actor, input.tenantId)
    this.assertActorCanManagePolicy(actor, input.accountId)

    if (input.planId) {
      await this.ensurePlanBelongsToTenant(input.planId, tenantId)
    }

    if (input.accountId) {
      await this.ensureAccountBelongsToTenant(input.accountId, tenantId)
    }

    const isPlatform = actor.scope === 'platform'

    const policy = await this.prismaService.feePolicy.create({
      data: {
        tenantId,
        method: input.method,
        appliesTo: input.appliesTo,
        percentBps: input.percentBps,
        fixedAmount: this.toDecimal(input.fixedAmount),
        minFee: this.toDecimal(input.minFee),
        maxFee: this.toDecimal(input.maxFee),
        currency: input.currency,
        validFrom: input.validFrom ?? new Date(),
        validTo: input.validTo,
        active: isPlatform ? (input.active ?? true) : false,
        planId: input.planId,
        accountId: input.accountId,
        approvalStatus: isPlatform ? 'APPROVED' : 'PENDING',
        createdByUserId: actor.scope === 'tenant' ? actor.sub : null,
        requestedAt: isPlatform ? null : new Date(),
        approvedByUserId: isPlatform ? actor.sub : null,
        approvedAt: isPlatform ? new Date() : null,
      },
      select: {
        id: true,
        method: true,
        appliesTo: true,
        percentBps: true,
        fixedAmount: true,
        minFee: true,
        maxFee: true,
        currency: true,
        validFrom: true,
        validTo: true,
        active: true,
        approvalStatus: true,
        planId: true,
        accountId: true,
        tenantId: true,
        createdAt: true,
        updatedAt: true,
      },
    })

    await this.messageBrokerService.publish(
      isPlatform ? 'fees.policy.approved' : 'fees.policy.approval_requested',
      {
        actorId: actor.sub,
        actorScope: actor.scope,
        tenantId,
        feePolicyId: policy.id,
        approvalStatus: policy.approvalStatus,
      },
    )

    return policy
  }

  async listPolicies(query: ListFeePoliciesQuery, actor: UserPayload) {
    const tenantId = this.resolveTargetTenantId(actor, query.tenantId)
    const { page, limit, method, appliesTo, currency, planId, accountId } =
      query
    const skip = (page - 1) * limit

    const where = {
      tenantId,
      ...(method ? { method } : {}),
      ...(appliesTo ? { appliesTo } : {}),
      ...(currency ? { currency } : {}),
      ...(planId ? { planId } : {}),
      ...(accountId ? { accountId } : {}),
      ...('active' in query ? { active: query.active } : {}),
    }

    const [total, policies] = await this.prismaService.$transaction([
      this.prismaService.feePolicy.count({ where }),
      this.prismaService.feePolicy.findMany({
        where,
        select: {
          id: true,
          method: true,
          appliesTo: true,
          percentBps: true,
          fixedAmount: true,
          minFee: true,
          maxFee: true,
          currency: true,
          validFrom: true,
          validTo: true,
          active: true,
          approvalStatus: true,
          planId: true,
          accountId: true,
          tenantId: true,
          createdByUserId: true,
          approvedByUserId: true,
          requestedAt: true,
          approvedAt: true,
          rejectedAt: true,
          rejectedReason: true,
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

    const policy = await this.prismaService.feePolicy.findFirst({
      where: { id, tenantId },
      select: {
        id: true,
        method: true,
        appliesTo: true,
        percentBps: true,
        fixedAmount: true,
        minFee: true,
        maxFee: true,
        currency: true,
        validFrom: true,
        validTo: true,
        active: true,
        approvalStatus: true,
        planId: true,
        accountId: true,
        tenantId: true,
        createdByUserId: true,
        approvedByUserId: true,
        requestedAt: true,
        approvedAt: true,
        rejectedAt: true,
        rejectedReason: true,
        createdAt: true,
        updatedAt: true,
      },
    })

    if (!policy) {
      throw new AppHttpException(404, {
        code: 'FEE_POLICY_NOT_FOUND',
        message: 'Política de taxa não encontrada.',
        details: { id },
      })
    }

    return policy
  }

  async updatePolicy(
    id: string,
    input: UpdateFeePolicyInput,
    actor: UserPayload,
  ) {
    const tenantId = this.resolveTargetTenantId(actor, input.tenantId)

    const existing = await this.prismaService.feePolicy.findFirst({
      where: { id, tenantId },
      select: { id: true, accountId: true },
    })

    if (!existing) {
      throw new AppHttpException(404, {
        code: 'FEE_POLICY_NOT_FOUND',
        message: 'Política de taxa não encontrada.',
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

    const feePolicyData: Prisma.FeePolicyUncheckedUpdateInput = {
      active: isPlatform ? (input.active ?? true) : false,
      approvalStatus: isPlatform ? 'APPROVED' : 'PENDING',
      ...(isPlatform ? {} : { createdByUserId: actor.sub }),
      requestedAt: isPlatform ? null : new Date(),
      approvedByUserId: isPlatform ? actor.sub : null,
      approvedAt: isPlatform ? new Date() : null,
      rejectedAt: null,
      rejectedReason: null,
    }
    if ('method' in input) feePolicyData.method = input.method
    if ('appliesTo' in input) feePolicyData.appliesTo = input.appliesTo
    if ('percentBps' in input) feePolicyData.percentBps = input.percentBps
    if (input.fixedAmount !== undefined) {
      feePolicyData.fixedAmount = this.toDecimal(input.fixedAmount)
    }
    if (input.minFee !== undefined)
      feePolicyData.minFee = this.toDecimal(input.minFee)
    if (input.maxFee !== undefined)
      feePolicyData.maxFee = this.toDecimal(input.maxFee)
    if ('currency' in input) feePolicyData.currency = input.currency
    if ('validFrom' in input) feePolicyData.validFrom = input.validFrom
    if ('validTo' in input) feePolicyData.validTo = input.validTo
    if ('planId' in input) feePolicyData.planId = input.planId
    if ('accountId' in input) feePolicyData.accountId = input.accountId

    const updated = await this.prismaService.feePolicy.update({
      where: { id },
      data: feePolicyData,
      select: {
        id: true,
        method: true,
        appliesTo: true,
        percentBps: true,
        fixedAmount: true,
        minFee: true,
        maxFee: true,
        currency: true,
        validFrom: true,
        validTo: true,
        active: true,
        approvalStatus: true,
        planId: true,
        accountId: true,
        tenantId: true,
        createdAt: true,
        updatedAt: true,
      },
    })

    await this.messageBrokerService.publish(
      isPlatform ? 'fees.policy.approved' : 'fees.policy.approval_requested',
      {
        actorId: actor.sub,
        actorScope: actor.scope,
        tenantId,
        feePolicyId: updated.id,
        approvalStatus: updated.approvalStatus,
      },
    )

    return updated
  }

  async approvePolicy(id: string, actor: UserPayload, tenantIdInput?: string) {
    this.ensurePlatformAdmin(actor)
    const tenantId = this.resolveTargetTenantId(actor, tenantIdInput)

    const policy = await this.prismaService.feePolicy.findFirst({
      where: { id, tenantId },
      select: { id: true },
    })

    if (!policy) {
      throw new AppHttpException(404, {
        code: 'FEE_POLICY_NOT_FOUND',
        message: 'Política de taxa não encontrada.',
        details: { id },
      })
    }

    const approved = await this.prismaService.feePolicy.update({
      where: { id },
      data: {
        approvalStatus: 'APPROVED',
        active: true,
        approvedByUserId: actor.sub,
        approvedAt: new Date(),
        rejectedAt: null,
        rejectedReason: null,
      },
      select: {
        id: true,
        approvalStatus: true,
        active: true,
        approvedByUserId: true,
        approvedAt: true,
      },
    })

    await this.messageBrokerService.publish('fees.policy.approved', {
      actorId: actor.sub,
      actorScope: actor.scope,
      tenantId,
      feePolicyId: approved.id,
    })

    return approved
  }

  async rejectPolicy(
    id: string,
    input: RejectFeePolicyInput,
    actor: UserPayload,
    tenantIdInput?: string,
  ) {
    this.ensurePlatformAdmin(actor)
    const tenantId = this.resolveTargetTenantId(actor, tenantIdInput)

    const policy = await this.prismaService.feePolicy.findFirst({
      where: { id, tenantId },
      select: { id: true },
    })

    if (!policy) {
      throw new AppHttpException(404, {
        code: 'FEE_POLICY_NOT_FOUND',
        message: 'Política de taxa não encontrada.',
        details: { id },
      })
    }

    const rejected = await this.prismaService.feePolicy.update({
      where: { id },
      data: {
        approvalStatus: 'REJECTED',
        active: false,
        approvedByUserId: actor.sub,
        rejectedAt: new Date(),
        rejectedReason: input.reason,
      },
      select: {
        id: true,
        approvalStatus: true,
        active: true,
        rejectedAt: true,
        rejectedReason: true,
      },
    })

    await this.messageBrokerService.publish('fees.policy.rejected', {
      actorId: actor.sub,
      actorScope: actor.scope,
      tenantId,
      feePolicyId: rejected.id,
      reason: input.reason,
    })

    return rejected
  }

  async setDefaultPlan(input: SetDefaultFeePlanInput, actor: UserPayload) {
    this.ensurePlatformAdmin(actor)
    const tenantId = this.resolveTargetTenantId(actor, input.tenantId)

    await this.ensurePlanBelongsToTenant(input.feePlanId, tenantId)

    const globalSettings = await this.prismaService.globalSettings.upsert({
      where: { tenantId },
      create: {
        tenantId,
        defaultFeePlanId: input.feePlanId,
      },
      update: {
        defaultFeePlanId: input.feePlanId,
      },
      select: {
        id: true,
        tenantId: true,
        defaultFeePlanId: true,
        defaultCommissionPlanId: true,
        updatedAt: true,
      },
    })

    await this.messageBrokerService.publish('fees.default-plan.updated', {
      actorId: actor.sub,
      actorScope: actor.scope,
      tenantId,
      feePlanId: input.feePlanId,
    })

    return globalSettings
  }

  async resolveEffectivePolicy(
    query: ResolveEffectiveFeePolicyQuery,
    actor: UserPayload,
  ) {
    const tenantId = this.resolveTargetTenantId(actor, query.tenantId)

    return this.baseFeesService.resolvePolicyLayersByTenant({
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
        'Manager pode alterar apenas política de taxa vinculada a account específica.',
    })
  }

  private async ensurePlanBelongsToTenant(planId: string, tenantId: string) {
    const plan = await this.prismaService.feePlan.findFirst({
      where: {
        id: planId,
        tenantId,
      },
      select: { id: true },
    })

    if (!plan) {
      throw new AppHttpException(404, {
        code: 'FEE_PLAN_NOT_FOUND',
        message: 'Plano de taxas não encontrado.',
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
