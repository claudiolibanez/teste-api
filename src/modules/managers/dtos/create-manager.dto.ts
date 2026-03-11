import { createZodDto } from 'nestjs-zod'

import { createManagerSchema } from '@/modules/managers/schemas/managers.schema'

export class CreateManagerDto extends createZodDto(createManagerSchema) {}
