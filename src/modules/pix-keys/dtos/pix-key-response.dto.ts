import { createZodDto } from 'nestjs-zod'

import { pixKeyResponseSchema } from '@/modules/pix-keys/schemas/pix-keys.schema'

export class PixKeyResponseDto extends createZodDto(pixKeyResponseSchema) {}
