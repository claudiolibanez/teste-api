import { createZodDto } from 'nestjs-zod'

import { updateTenantLegalSettingsSchema } from '@/modules/settings/schemas/settings.schema'

export class UpdateTenantLegalSettingsDto extends createZodDto(
  updateTenantLegalSettingsSchema,
) {}
