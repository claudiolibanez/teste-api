import { createZodDto } from 'nestjs-zod'

import { pixKeyIdParamsSchema } from '@/modules/pix-keys/schemas/pix-keys.schema'

export class PixKeyIdParamsDto extends createZodDto(pixKeyIdParamsSchema) {}
