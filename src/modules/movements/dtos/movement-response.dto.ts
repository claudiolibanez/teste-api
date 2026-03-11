import { createZodDto } from 'nestjs-zod'

import { movementResponseSchema } from '@/modules/movements/schemas/movements.schema'

export class MovementResponseDto extends createZodDto(movementResponseSchema) {}
