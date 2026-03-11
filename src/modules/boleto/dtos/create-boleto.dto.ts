import { createZodDto } from 'nestjs-zod'

import { createBoletoSchema } from '@/modules/boleto/schemas/boleto.schema'

export class CreateBoletoDto extends createZodDto(createBoletoSchema) {}
