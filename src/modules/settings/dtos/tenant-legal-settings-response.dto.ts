import { createZodDto } from 'nestjs-zod'

import { tenantLegalSettingsResponseSchema } from '@/modules/settings/schemas/settings.schema'

export class TenantLegalSettingsResponseDto extends createZodDto(
  tenantLegalSettingsResponseSchema,
) {}
