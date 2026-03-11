import { Injectable } from '@nestjs/common'

import { AppHttpException } from '@/common/errors/app-http.exception'
import { PrismaService } from '@/modules/prisma/prisma.service'
import { TenancyService } from '@/modules/tenancy/tenancy.service'
import type { WalletBalanceResponse } from '@/modules/wallets/schemas/wallets.schema'

const DEFAULT_CURRENCY = 'BRL'
const DEFAULT_KIND = 'DEFAULT'

@Injectable()
export class WalletsService {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly tenancyService: TenancyService,
  ) {}

  async addBalance(accountId: string, amount: number) {
    this.ensureValidAmount(amount)

    const { wallet } = await this.resolveWallet(accountId)
    const nextBalance = this.roundAmount(this.toAmount(wallet.balance) + amount)

    const updatedWallet = await this.prismaService.wallet.update({
      where: {
        accountId_currency_kind: {
          accountId,
          currency: DEFAULT_CURRENCY,
          kind: DEFAULT_KIND,
        },
      },
      data: {
        balance: nextBalance,
      },
      select: {
        accountId: true,
        currency: true,
        kind: true,
        balance: true,
        blockedBalance: true,
      },
    })

    return this.toResponse(updatedWallet)
  }

  async blockBalance(accountId: string, amount: number) {
    this.ensureValidAmount(amount)

    const { wallet } = await this.resolveWallet(accountId)
    const balance = this.toAmount(wallet.balance)
    const blockedBalance = this.toAmount(wallet.blockedBalance)
    const availableBalance = this.roundAmount(balance - blockedBalance)

    if (amount > availableBalance) {
      throw new AppHttpException(409, {
        code: 'INSUFFICIENT_AVAILABLE_BALANCE',
        message: 'Saldo disponível insuficiente para bloqueio.',
        details: { accountId, amount, availableBalance },
      })
    }

    const updatedWallet = await this.prismaService.wallet.update({
      where: {
        accountId_currency_kind: {
          accountId,
          currency: DEFAULT_CURRENCY,
          kind: DEFAULT_KIND,
        },
      },
      data: {
        blockedBalance: this.roundAmount(blockedBalance + amount),
      },
      select: {
        accountId: true,
        currency: true,
        kind: true,
        balance: true,
        blockedBalance: true,
      },
    })

    return this.toResponse(updatedWallet)
  }

  async getBalance(accountId: string) {
    const { wallet } = await this.resolveWallet(accountId)
    return this.toResponse(wallet)
  }

  async unblockBalance(accountId: string, amount: number) {
    this.ensureValidAmount(amount)

    const { wallet } = await this.resolveWallet(accountId)
    const blockedBalance = this.toAmount(wallet.blockedBalance)

    if (amount > blockedBalance) {
      throw new AppHttpException(409, {
        code: 'INSUFFICIENT_BLOCKED_BALANCE',
        message: 'Saldo bloqueado insuficiente para desbloqueio.',
        details: { accountId, amount, blockedBalance },
      })
    }

    const updatedWallet = await this.prismaService.wallet.update({
      where: {
        accountId_currency_kind: {
          accountId,
          currency: DEFAULT_CURRENCY,
          kind: DEFAULT_KIND,
        },
      },
      data: {
        blockedBalance: this.roundAmount(blockedBalance - amount),
      },
      select: {
        accountId: true,
        currency: true,
        kind: true,
        balance: true,
        blockedBalance: true,
      },
    })

    return this.toResponse(updatedWallet)
  }

  async resetBalance(accountId: string) {
    await this.resolveWallet(accountId)

    const updatedWallet = await this.prismaService.wallet.update({
      where: {
        accountId_currency_kind: {
          accountId,
          currency: DEFAULT_CURRENCY,
          kind: DEFAULT_KIND,
        },
      },
      data: {
        balance: 0,
        blockedBalance: 0,
      },
      select: {
        accountId: true,
        currency: true,
        kind: true,
        balance: true,
        blockedBalance: true,
      },
    })

    return this.toResponse(updatedWallet)
  }

  private async resolveWallet(accountId: string) {
    const tenantId = this.requireTenantId()

    const account = await this.prismaService.account.findFirst({
      where: {
        id: accountId,
        tenantId,
        deletedAt: null,
      },
      select: {
        id: true,
        tenantId: true,
      },
    })

    if (!account) {
      throw new AppHttpException(404, {
        code: 'ACCOUNT_NOT_FOUND',
        message: 'Conta não encontrada.',
        details: { accountId },
      })
    }

    const existingWallet = await this.prismaService.wallet.findUnique({
      where: {
        accountId_currency_kind: {
          accountId,
          currency: DEFAULT_CURRENCY,
          kind: DEFAULT_KIND,
        },
      },
      select: {
        accountId: true,
        currency: true,
        kind: true,
        balance: true,
        blockedBalance: true,
      },
    })

    if (existingWallet) {
      return { wallet: existingWallet }
    }

    const createdWallet = await this.prismaService.wallet.create({
      data: {
        accountId,
        tenantId,
        currency: DEFAULT_CURRENCY,
        kind: DEFAULT_KIND,
        balance: 0,
        blockedBalance: 0,
      },
      select: {
        accountId: true,
        currency: true,
        kind: true,
        balance: true,
        blockedBalance: true,
      },
    })

    return { wallet: createdWallet }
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

  private ensureValidAmount(amount: number) {
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new AppHttpException(400, {
        code: 'INVALID_AMOUNT',
        message: 'O valor informado deve ser maior que zero.',
        details: { amount },
      })
    }
  }

  private toResponse(wallet: {
    accountId: string
    currency: string
    kind: string
    balance: unknown
    blockedBalance: unknown
  }): WalletBalanceResponse {
    const balance = this.toAmount(wallet.balance)
    const blockedBalance = this.toAmount(wallet.blockedBalance)

    return {
      accountId: wallet.accountId,
      currency: wallet.currency,
      kind: wallet.kind,
      balance,
      blockedBalance,
      availableBalance: this.roundAmount(balance - blockedBalance),
    }
  }

  private toAmount(value: unknown) {
    return this.roundAmount(Number(value))
  }

  private roundAmount(value: number) {
    return Math.round((value + Number.EPSILON) * 100) / 100
  }
}
