import { createZodDto } from 'nestjs-zod'

import { createPixKeySchema } from '@/modules/pix-keys/schemas/pix-keys.schema'

export class CreatePixKeyDto extends createZodDto(createPixKeySchema) {}
