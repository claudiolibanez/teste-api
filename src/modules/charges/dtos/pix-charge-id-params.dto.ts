import { createZodDto } from 'nestjs-zod'

import { pixChargeIdParamsSchema } from '@/modules/charges/schemas/charges.schema'

export class PixChargeIdParamsDto extends createZodDto(
  pixChargeIdParamsSchema,
) {}
