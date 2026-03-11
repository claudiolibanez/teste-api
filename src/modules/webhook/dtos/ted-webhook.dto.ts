import { createZodDto } from 'nestjs-zod'

import { tedWebhookSchema } from '@/modules/webhook/schemas/webhook.schema'

export class TedWebhookDto extends createZodDto(tedWebhookSchema) {}
