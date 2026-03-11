import { createZodDto } from 'nestjs-zod'

import { pixChargeResponseSchema } from '@/modules/charges/schemas/charges.schema'

export class PixChargeResponseDto extends createZodDto(
  pixChargeResponseSchema,
) {}
