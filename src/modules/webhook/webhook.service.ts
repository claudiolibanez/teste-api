import { Injectable } from '@nestjs/common'

import { AppHttpException } from '@/common/errors/app-http.exception'
import { Prisma } from '@/generated/prisma/client'
import { PrismaService } from '@/modules/prisma/prisma.service'
import type {
  BoletoWebhookInput,
  PixWebhookInput,
  TedWebhookInput,
  TevWebhookInput,
} from '@/modules/webhook/schemas/webhook.schema'

@Injectable()
export class WebhookService {
  constructor(private readonly prismaService: PrismaService) {}

  async handlePix(input: PixWebhookInput) {
    const updated = await this.settleChargeWebhook({
      method: 'PIX',
      entity: 'PIX',
      input,
    })

    return {
      processed: true,
      entity: 'PIX' as const,
      id: updated.id,
      status: updated.status,
    }
  }

  async handleBoleto(input: BoletoWebhookInput) {
    const updated = await this.settleChargeWebhook({
      method: 'BANK_SLIP',
      entity: 'BOLETO',
      input,
    })

    return {
      processed: true,
      entity: 'BOLETO' as const,
      id: updated.id,
      status: updated.status,
    }
  }

  async handleTed(input: TedWebhookInput) {
    const updated = await this.updateTransferWebhook({
      kind: 'TED',
      entity: 'TED',
      input,
    })

    return {
      processed: true,
      entity: 'TED' as const,
      id: updated.id,
      status: updated.status,
    }
  }

  async handleTev(input: TevWebhookInput) {
    const updated = await this.updateTransferWebhook({
      kind: 'INTRALEDGER',
      entity: 'TEV',
      input,
    })

    return {
      processed: true,
      entity: 'TEV' as const,
      id: updated.id,
      status: updated.status,
    }
  }

  private async settleChargeWebhook(params: {
    method: 'PIX' | 'BANK_SLIP'
    entity: 'PIX' | 'BOLETO'
    input: PixWebhookInput | BoletoWebhookInput
  }) {
    const { method, entity, input } = params

    return this.prismaService.$transaction(async (tx) => {
      const charge = await tx.charge.findFirst({
        where: {
          tenantId: input.tenantId,
          method,
          ...(input.chargeId
            ? { id: input.chargeId }
            : { gatewayChargeId: input.gatewayChargeId }),
        },
        select: {
          id: true,
          amount: true,
          currency: true,
          status: true,
          accountId: true,
        },
      })

      if (!charge) {
        throw new AppHttpException(404, {
          code: `${entity}_CHARGE_NOT_FOUND`,
          message: `Cobrança ${entity} não encontrada.`,
          details: {
            chargeId: input.chargeId,
            gatewayChargeId: input.gatewayChargeId,
          },
        })
      }

      if (this.shouldIgnoreChargeTransition(charge.status, input.status)) {
        return {
          id: charge.id,
          status: charge.status,
        }
      }

      const updated = await tx.charge.update({
        where: { id: charge.id },
        data: {
          status: input.status,
          paidAt: input.status === 'PAID' ? (input.paidAt ?? new Date()) : null,
          canceledAt:
            input.status === 'CANCELED'
              ? (input.canceledAt ?? new Date())
              : null,
          gatewayPayload: input.raw as Prisma.InputJsonValue | undefined,
        },
        select: {
          id: true,
          status: true,
        },
      })

      if (input.status === 'PAID') {
        const idempotencyKey = `webhook:${method.toLowerCase()}:${charge.id}:paid`
        const movement = await tx.movement.findFirst({
          where: {
            tenantId: input.tenantId,
            accountId: charge.accountId,
            chargeId: charge.id,
            idempotencyKey,
          },
          select: { id: true },
        })

        if (!movement) {
          try {
            await tx.movement.create({
              data: {
                type: 'IN',
                method,
                amount: Number(charge.amount),
                feeAmount: 0,
                netAmount: Number(charge.amount),
                currency: charge.currency,
                status: 'SETTLED',
                occurredAt: input.occurredAt ?? new Date(),
                idempotencyKey,
                accountId: charge.accountId,
                chargeId: charge.id,
                raw: input.raw as Prisma.InputJsonValue | undefined,
                tenantId: input.tenantId,
              },
              select: { id: true },
            })
          } catch (error) {
            if (!this.isUniqueViolation(error)) {
              throw error
            }
          }
        }
      }

      return updated
    })
  }

  private async updateTransferWebhook(params: {
    kind: 'TED' | 'INTRALEDGER'
    entity: 'TED' | 'TEV'
    input: TedWebhookInput | TevWebhookInput
  }) {
    const { kind, entity, input } = params

    const transfer = await this.prismaService.transfer.findFirst({
      where: {
        tenantId: input.tenantId,
        kind,
        ...(input.transferId
          ? { id: input.transferId }
          : { gatewayTransferId: input.gatewayTransferId }),
      },
      select: {
        id: true,
        status: true,
      },
    })

    if (!transfer) {
      throw new AppHttpException(404, {
        code: `${entity}_TRANSFER_NOT_FOUND`,
        message: `Transferência ${entity} não encontrada.`,
        details: {
          transferId: input.transferId,
          gatewayTransferId: input.gatewayTransferId,
        },
      })
    }

    if (this.shouldIgnoreTransferTransition(transfer.status, input.status)) {
      return {
        id: transfer.id,
        status: transfer.status,
      }
    }

    return this.prismaService.transfer.update({
      where: { id: transfer.id },
      data: {
        status: input.status,
        failureCode:
          input.status === 'FAILED' || input.status === 'CANCELED'
            ? (input.failureCode ?? null)
            : null,
        failureMsg:
          input.status === 'FAILED' || input.status === 'CANCELED'
            ? (input.failureMsg ?? null)
            : null,
        raw: input.raw as Prisma.InputJsonValue | undefined,
      },
      select: {
        id: true,
        status: true,
      },
    })
  }

  private shouldIgnoreChargeTransition(current: string, next: string) {
    const terminal = new Set(['PAID', 'EXPIRED', 'CANCELED'])
    return terminal.has(current) && current !== next
  }

  private shouldIgnoreTransferTransition(current: string, next: string) {
    const terminal = new Set(['SETTLED', 'FAILED', 'CANCELED'])
    return terminal.has(current) && current !== next
  }

  private isUniqueViolation(error: unknown) {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      (error as { code?: string }).code === 'P2002'
    )
  }
}
