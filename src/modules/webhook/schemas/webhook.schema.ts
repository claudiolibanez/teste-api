import { z } from 'zod'

const chargeStatusSchema = z.enum(['ACTIVE', 'PAID', 'EXPIRED', 'CANCELED'])
const transferStatusSchema = z.enum([
  'PENDING',
  'AUTHORIZED',
  'IN_REVIEW',
  'FAILED',
  'CANCELED',
  'SETTLED',
])

const baseWebhookSchema = z.object({
  tenantId: z.string().uuid(),
  occurredAt: z.coerce.date().optional(),
  raw: z.unknown().optional(),
})

const chargeRefSchema = z
  .object({
    chargeId: z.string().uuid().optional(),
    gatewayChargeId: z.string().trim().min(1).max(255).optional(),
  })
  .refine((value) => value.chargeId || value.gatewayChargeId, {
    message: 'chargeId or gatewayChargeId is required',
    path: ['chargeId'],
  })

const transferRefSchema = z
  .object({
    transferId: z.string().uuid().optional(),
    gatewayTransferId: z.string().trim().min(1).max(255).optional(),
  })
  .refine((value) => value.transferId || value.gatewayTransferId, {
    message: 'transferId or gatewayTransferId is required',
    path: ['transferId'],
  })

export const pixWebhookSchema = baseWebhookSchema
  .merge(chargeRefSchema)
  .extend({
    status: chargeStatusSchema,
    paidAt: z.coerce.date().optional(),
    canceledAt: z.coerce.date().optional(),
  })

export const boletoWebhookSchema = baseWebhookSchema
  .merge(chargeRefSchema)
  .extend({
    status: chargeStatusSchema,
    paidAt: z.coerce.date().optional(),
    canceledAt: z.coerce.date().optional(),
  })

export const tedWebhookSchema = baseWebhookSchema
  .merge(transferRefSchema)
  .extend({
    status: transferStatusSchema,
    failureCode: z.string().trim().min(1).max(120).optional(),
    failureMsg: z.string().trim().min(1).max(500).optional(),
  })

export const tevWebhookSchema = baseWebhookSchema
  .merge(transferRefSchema)
  .extend({
    status: transferStatusSchema,
    failureCode: z.string().trim().min(1).max(120).optional(),
    failureMsg: z.string().trim().min(1).max(500).optional(),
  })

export const webhookAckSchema = z.object({
  processed: z.boolean(),
  entity: z.enum(['PIX', 'BOLETO', 'TED', 'TEV']),
  id: z.string(),
  status: z.string(),
})

export type PixWebhookInput = z.infer<typeof pixWebhookSchema>
export type BoletoWebhookInput = z.infer<typeof boletoWebhookSchema>
export type TedWebhookInput = z.infer<typeof tedWebhookSchema>
export type TevWebhookInput = z.infer<typeof tevWebhookSchema>
