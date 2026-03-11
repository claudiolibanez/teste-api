import { createZodDto } from 'nestjs-zod'

import { pixWebhookSchema } from '@/modules/webhook/schemas/webhook.schema'

export class PixWebhookDto extends createZodDto(pixWebhookSchema) {}
