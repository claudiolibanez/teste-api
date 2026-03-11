import { createZodDto } from 'nestjs-zod'

import { webhookAckSchema } from '@/modules/webhook/schemas/webhook.schema'

export class WebhookAckResponseDto extends createZodDto(webhookAckSchema) {}
