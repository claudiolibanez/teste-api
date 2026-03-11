import { createZodDto } from 'nestjs-zod'

import { boletoWebhookSchema } from '@/modules/webhook/schemas/webhook.schema'

export class BoletoWebhookDto extends createZodDto(boletoWebhookSchema) {}
