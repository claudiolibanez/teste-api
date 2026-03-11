import { createZodDto } from 'nestjs-zod'

import { listMovementsQuerySchema } from '@/modules/movements/schemas/movements.schema'

export class ListMovementsQueryDto extends createZodDto(
  listMovementsQuerySchema,
) {}
