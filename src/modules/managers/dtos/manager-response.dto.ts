import { createZodDto } from 'nestjs-zod'

import { managerResponseSchema } from '@/modules/managers/schemas/managers.schema'

export class ManagerResponseDto extends createZodDto(managerResponseSchema) {}
