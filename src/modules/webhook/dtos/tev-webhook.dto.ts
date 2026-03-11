import { createZodDto } from 'nestjs-zod'

import { tevWebhookSchema } from '@/modules/webhook/schemas/webhook.schema'

export class TevWebhookDto extends createZodDto(tevWebhookSchema) {}
