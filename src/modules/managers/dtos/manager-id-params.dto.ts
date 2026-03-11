import { createZodDto } from 'nestjs-zod'

import { managerIdParamsSchema } from '@/modules/managers/schemas/managers.schema'

export class ManagerIdParamsDto extends createZodDto(managerIdParamsSchema) {}
