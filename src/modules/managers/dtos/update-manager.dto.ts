import { createZodDto } from 'nestjs-zod'

import { updateManagerSchema } from '@/modules/managers/schemas/managers.schema'

export class UpdateManagerDto extends createZodDto(updateManagerSchema) {}
