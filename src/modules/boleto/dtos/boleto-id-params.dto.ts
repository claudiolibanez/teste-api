import { createZodDto } from 'nestjs-zod'

import { boletoIdParamsSchema } from '@/modules/boleto/schemas/boleto.schema'

export class BoletoIdParamsDto extends createZodDto(boletoIdParamsSchema) {}
