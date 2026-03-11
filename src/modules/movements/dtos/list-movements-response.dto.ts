import { createZodDto } from 'nestjs-zod'

import { listMovementsResponseSchema } from '@/modules/movements/schemas/movements.schema'

export class ListMovementsResponseDto extends createZodDto(
  listMovementsResponseSchema,
) {}
