import type { INestApplication } from '@nestjs/common'
import { APP_PIPE } from '@nestjs/core'
import { Test } from '@nestjs/testing'
import { ZodValidationPipe } from 'nestjs-zod'
import request from 'supertest'
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'

import { PrismaService } from '@/modules/prisma/prisma.service'
import { WebhookController } from '@/modules/webhook/webhook.controller'
import { WebhookService } from '@/modules/webhook/webhook.service'

describe('Webhook e2e', () => {
  let app: INestApplication
  let httpServer: any

  let chargesState: any[] = []
  let transfersState: any[] = []
  let movementsState: any[] = []

  const prismaService = {
    charge: {
      findFirst: vi.fn(async ({ where }: { where: any }) => {
        return (
          chargesState.find((charge) => {
            if (
              charge.tenantId !== where.tenantId ||
              charge.method !== where.method
            ) {
              return false
            }

            if (where.id) {
              return charge.id === where.id
            }

            return charge.gatewayChargeId === where.gatewayChargeId
          }) ?? null
        )
      }),
      update: vi.fn(
        async ({ where, data }: { where: { id: string }; data: any }) => {
          const index = chargesState.findIndex((item) => item.id === where.id)
          if (index === -1) {
            return null
          }

          chargesState[index] = {
            ...chargesState[index],
            ...data,
          }

          return {
            id: chargesState[index].id,
            status: chargesState[index].status,
          }
        },
      ),
    },
    transfer: {
      findFirst: vi.fn(async ({ where }: { where: any }) => {
        return (
          transfersState.find((transfer) => {
            if (
              transfer.tenantId !== where.tenantId ||
              transfer.kind !== where.kind
            ) {
              return false
            }

            if (where.id) {
              return transfer.id === where.id
            }

            return transfer.gatewayTransferId === where.gatewayTransferId
          }) ?? null
        )
      }),
      update: vi.fn(
        async ({ where, data }: { where: { id: string }; data: any }) => {
          const index = transfersState.findIndex((item) => item.id === where.id)
          if (index === -1) {
            return null
          }

          transfersState[index] = {
            ...transfersState[index],
            ...data,
          }

          return {
            id: transfersState[index].id,
            status: transfersState[index].status,
          }
        },
      ),
    },
    movement: {
      findFirst: vi.fn(async ({ where }: { where: any }) => {
        return (
          movementsState.find(
            (movement) =>
              movement.tenantId === where.tenantId &&
              movement.accountId === where.accountId &&
              movement.chargeId === where.chargeId &&
              movement.idempotencyKey === where.idempotencyKey,
          ) ?? null
        )
      }),
      create: vi.fn(async ({ data }: { data: any }) => {
        const created = { id: `movement-${movementsState.length + 1}`, ...data }
        movementsState.push(created)
        return { id: created.id }
      }),
    },
    $transaction: vi.fn(async (cb: any) => cb(prismaService)),
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [WebhookController],
      providers: [
        WebhookService,
        { provide: PrismaService, useValue: prismaService },
        { provide: APP_PIPE, useClass: ZodValidationPipe },
      ],
    }).compile()

    app = moduleRef.createNestApplication()
    await app.init()
    httpServer = app.getHttpServer()
  })

  beforeEach(() => {
    vi.clearAllMocks()

    chargesState = [
      {
        id: '55555555-5555-4555-8555-555555555555',
        gatewayChargeId: 'gw-pix-123',
        method: 'PIX',
        amount: '120.50',
        currency: 'BRL',
        status: 'ACTIVE',
        accountId: '33333333-3333-4333-8333-333333333333',
        tenantId: '22222222-2222-4222-8222-222222222222',
      },
      {
        id: '44444444-4444-4444-8444-444444444444',
        gatewayChargeId: 'gw-boleto-123',
        method: 'BANK_SLIP',
        amount: '90.00',
        currency: 'BRL',
        status: 'ACTIVE',
        accountId: '33333333-3333-4333-8333-333333333333',
        tenantId: '22222222-2222-4222-8222-222222222222',
      },
    ]

    transfersState = [
      {
        id: '66666666-6666-4666-8666-666666666666',
        gatewayTransferId: 'gw-ted-123',
        kind: 'TED',
        status: 'PENDING',
        tenantId: '22222222-2222-4222-8222-222222222222',
      },
      {
        id: '77777777-7777-4777-8777-777777777777',
        gatewayTransferId: 'gw-tev-123',
        kind: 'INTRALEDGER',
        status: 'PENDING',
        tenantId: '22222222-2222-4222-8222-222222222222',
      },
    ]

    movementsState = []
  })

  afterAll(async () => {
    await app.close()
  })

  it('should process pix, boleto, ted and tev webhook responses', async () => {
    const pix = await request(httpServer)
      .post('/webhook/pix')
      .send({
        chargeId: '55555555-5555-4555-8555-555555555555',
        tenantId: '22222222-2222-4222-8222-222222222222',
        status: 'PAID',
      })
      .expect(200)

    expect(pix.body).toMatchObject({
      processed: true,
      entity: 'PIX',
      id: '55555555-5555-4555-8555-555555555555',
      status: 'PAID',
    })

    const boleto = await request(httpServer)
      .post('/webhook/boleto')
      .send({
        gatewayChargeId: 'gw-boleto-123',
        tenantId: '22222222-2222-4222-8222-222222222222',
        status: 'PAID',
      })
      .expect(200)

    expect(boleto.body).toMatchObject({
      processed: true,
      entity: 'BOLETO',
      id: '44444444-4444-4444-8444-444444444444',
      status: 'PAID',
    })

    const ted = await request(httpServer)
      .post('/webhook/transfer/ted')
      .send({
        transferId: '66666666-6666-4666-8666-666666666666',
        tenantId: '22222222-2222-4222-8222-222222222222',
        status: 'SETTLED',
      })
      .expect(200)

    expect(ted.body).toMatchObject({
      processed: true,
      entity: 'TED',
      id: '66666666-6666-4666-8666-666666666666',
      status: 'SETTLED',
    })

    const tev = await request(httpServer)
      .post('/webhook/transfer/tev')
      .send({
        gatewayTransferId: 'gw-tev-123',
        tenantId: '22222222-2222-4222-8222-222222222222',
        status: 'FAILED',
        failureCode: 'BANK_TIMEOUT',
        failureMsg: 'timeout in provider',
      })
      .expect(200)

    expect(tev.body).toMatchObject({
      processed: true,
      entity: 'TEV',
      id: '77777777-7777-4777-8777-777777777777',
      status: 'FAILED',
    })
    expect(movementsState).toHaveLength(2)
  })

  it('should return 404 when pix charge is not found', async () => {
    const response = await request(httpServer)
      .post('/webhook/pix')
      .send({
        chargeId: '99999999-9999-4999-8999-999999999999',
        tenantId: '22222222-2222-4222-8222-222222222222',
        status: 'PAID',
      })
      .expect(404)

    expect(response.body.code).toBe('PIX_CHARGE_NOT_FOUND')
  })
})
