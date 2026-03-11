import { randomInt } from 'node:crypto'

import { Injectable } from '@nestjs/common'

import { AppHttpException } from '@/common/errors/app-http.exception'
import { HasherService } from '@/modules/hasher/hasher.service'
import { LoggerService } from '@/modules/logger/logger.service'
import { ManagerCodeService } from '@/modules/manager-code/manager-code.service'
import { MessageBrokerService } from '@/modules/message-broker/message-broker.service'
import type { CreateOnboardingInput } from '@/modules/onboarding/schemas/onboarding.schema'
import { PrismaService } from '@/modules/prisma/prisma.service'
import { TenancyService } from '@/modules/tenancy/tenancy.service'

@Injectable()
export class OnboardingService {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly tenancyService: TenancyService,
    private readonly hasherService: HasherService,
    private readonly managerCodeService: ManagerCodeService,
    private readonly messageBrokerService: MessageBrokerService,
    private readonly logger: LoggerService,
  ) {}

  async createClient(input: CreateOnboardingInput) {
    const tenantId = this.requireTenantId()

    const existingUser = await this.prismaService.user.findFirst({
      where: {
        email: input.email,
        deletedAt: null,
      },
      select: { id: true },
    })

    if (existingUser) {
      throw new AppHttpException(409, {
        code: 'USER_EMAIL_ALREADY_IN_USE',
        message: 'Já existe usuário com o e-mail informado.',
        details: { email: input.email },
      })
    }

    const existingAccount = await this.prismaService.account.findFirst({
      where: {
        tenantId,
        document: input.document,
        deletedAt: null,
      },
      select: { id: true },
    })

    if (existingAccount) {
      throw new AppHttpException(409, {
        code: 'ACCOUNT_DOCUMENT_ALREADY_IN_USE',
        message: 'Já existe conta com o documento informado neste tenant.',
        details: { document: input.document },
      })
    }

    const managerCode = input.managerCode
      ? await this.managerCodeService.validateForOnboarding(
          tenantId,
          input.managerCode,
        )
      : null

    const accountNumber = await this.generateUniqueAccountNumber(tenantId)
    const passwordHash = await this.hasherService.hash(input.password)

    const created = await this.prismaService.$transaction(async (tx) => {
      const address = await tx.address.create({
        data: {
          tenantId,
          postalCode: input.address.postalCode,
          street: input.address.street,
          number: input.address.number,
          addressComplement: input.address.addressComplement,
          neighborhood: input.address.neighborhood,
          city: input.address.city,
          state: input.address.state,
        },
        select: { id: true },
      })

      const account = await tx.account.create({
        data: {
          tenantId,
          name: input.accountName ?? input.name,
          document: input.document,
          personType: input.personType,
          status: 'INACTIVE',
          onboardingStatus: 'PENDING_APPROVAL',
          accountNumber,
          phoneNumber: input.phoneNumber,
          contactEmail: input.email,
          legalName: input.legalName,
          tradingName: input.tradingName,
          socialName: input.socialName,
          motherName: input.motherName,
          birthDate: input.birthDate,
          isPoliticallyExposedPerson: input.isPoliticallyExposedPerson ?? false,
          addressId: address.id,
          accountManagerId: managerCode?.managerId,
        },
        select: {
          id: true,
          name: true,
          accountNumber: true,
          tenantId: true,
          personType: true,
        },
      })

      if (input.partners && input.partners.length > 0) {
        for (const partnerInput of input.partners) {
          await tx.partner.create({
            data: {
              tenantId,
              accountId: account.id,
              addressId: address.id,
              documentNumber: partnerInput.documentNumber,
              fullName: partnerInput.fullName,
              socialName: partnerInput.socialName,
              motherName: partnerInput.motherName,
              birthDate: partnerInput.birthDate,
              phoneNumber: partnerInput.phoneNumber,
              email: partnerInput.email,
              isPoliticallyExposedPerson:
                partnerInput.isPoliticallyExposedPerson ?? false,
            },
            select: { id: true },
          })
        }
      }

      const user = await tx.user.create({
        data: {
          tenantId,
          accountId: account.id,
          name: input.name,
          email: input.email,
          passwordHash,
          role: 'CLIENT',
          status: 'ACTIVE',
          isVerified: false,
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
        },
      })

      if (managerCode) {
        await tx.managerCodeRedemption.create({
          data: {
            tenantId,
            codeId: managerCode.id,
            accountId: account.id,
          },
          select: { id: true },
        })

        await tx.accountManagerCode.update({
          where: { id: managerCode.id },
          data: {
            usedCount: { increment: 1 },
          },
          select: { id: true },
        })
      }

      return { account, user, managerCodeId: managerCode?.id ?? null }
    })

    await this.messageBrokerService.publish('onboarding.client.created', {
      tenantId,
      accountId: created.account.id,
      userId: created.user.id,
      personType: created.account.personType,
      managerCodeId: created.managerCodeId,
    })

    if (created.managerCodeId) {
      await this.messageBrokerService.publish('manager-codes.redeemed', {
        tenantId,
        managerCodeId: created.managerCodeId,
        accountId: created.account.id,
      })
    }

    this.logger.log('OnboardingService.createClient success', {
      tenantId,
      accountId: created.account.id,
      userId: created.user.id,
      personType: created.account.personType,
      withManagerCode: Boolean(created.managerCodeId),
    })

    return {
      message: 'Onboarding realizado com sucesso.',
      account: created.account,
      user: created.user,
    }
  }

  private requireTenantId() {
    const tenantId = this.tenancyService.getTenantId()

    if (!tenantId) {
      throw new AppHttpException(403, {
        code: 'TENANT_CONTEXT_REQUIRED',
        message: 'Onboarding disponível apenas em contexto de tenant.',
      })
    }

    return tenantId
  }

  private async generateUniqueAccountNumber(tenantId: string) {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const candidate = `${randomInt(10000000, 99999999)}`

      const exists = await this.prismaService.account.findFirst({
        where: {
          tenantId,
          accountNumber: candidate,
          deletedAt: null,
        },
        select: { id: true },
      })

      if (!exists) {
        return candidate
      }
    }

    throw new AppHttpException(500, {
      code: 'ACCOUNT_NUMBER_GENERATION_FAILED',
      message: 'Não foi possível gerar número de conta único.',
    })
  }
}
