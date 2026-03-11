import { Injectable } from '@nestjs/common'

import { AppHttpException } from '@/common/errors/app-http.exception'
import type { CreatePixKeyInput } from '@/modules/pix-keys/schemas/pix-keys.schema'
import { PrismaService } from '@/modules/prisma/prisma.service'
import { TenancyService } from '@/modules/tenancy/tenancy.service'

@Injectable()
export class PixKeysService {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly tenancyService: TenancyService,
  ) {}

  async create(input: CreatePixKeyInput) {
    const tenantId = this.requireTenantId()
    await this.ensureAccountExists(input.accountId, tenantId)

    try {
      return await this.prismaService.pixKey.create({
        data: {
          accountId: input.accountId,
          tenantId,
          type: input.type,
          value: input.value,
        },
        select: {
          id: true,
          accountId: true,
          tenantId: true,
          type: true,
          value: true,
          status: true,
          createdAt: true,
          updatedAt: true,
        },
      })
    } catch (error) {
      if (this.isUniqueConstraintError(error)) {
        throw new AppHttpException(409, {
          code: 'PIX_KEY_ALREADY_EXISTS',
          message: 'Já existe uma chave Pix com o valor informado.',
          details: { value: input.value },
        })
      }

      throw error
    }
  }

  async findAll() {
    const tenantId = this.requireTenantId()

    return this.prismaService.pixKey.findMany({
      where: { tenantId },
      select: {
        id: true,
        accountId: true,
        tenantId: true,
        type: true,
        value: true,
        status: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { createdAt: 'desc' },
    })
  }

  async remove(id: string) {
    const tenantId = this.requireTenantId()
    const deleted = await this.prismaService.pixKey.deleteMany({
      where: { id, tenantId },
    })

    if (deleted.count === 0) {
      throw new AppHttpException(404, {
        code: 'PIX_KEY_NOT_FOUND',
        message: 'Chave Pix não encontrada.',
        details: { id },
      })
    }
  }

  private async ensureAccountExists(accountId: string, tenantId: string) {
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

  private isUniqueConstraintError(error: unknown) {
    if (typeof error !== 'object' || error === null) {
      return false
    }

    return (
      'code' in error &&
      typeof error.code === 'string' &&
      error.code === 'P2002'
    )
  }
}
