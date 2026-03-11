import { createZodDto } from 'nestjs-zod'

import { createPixChargeSchema } from '@/modules/charges/schemas/charges.schema'

export class CreatePixChargeDto extends createZodDto(createPixChargeSchema) {}
