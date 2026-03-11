import { createZodDto } from 'nestjs-zod'

import { listBoletosQuerySchema } from '@/modules/boleto/schemas/boleto.schema'

export class ListBoletosQueryDto extends createZodDto(listBoletosQuerySchema) {}
