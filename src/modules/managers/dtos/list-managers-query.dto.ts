import { createZodDto } from 'nestjs-zod'

import { listManagersQuerySchema } from '@/modules/managers/schemas/managers.schema'

export class ListManagersQueryDto extends createZodDto(
  listManagersQuerySchema,
) {}
