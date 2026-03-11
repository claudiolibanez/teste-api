import { createZodDto } from 'nestjs-zod'

import { boletoResponseSchema } from '@/modules/boleto/schemas/boleto.schema'

export class BoletoResponseDto extends createZodDto(boletoResponseSchema) {}
