import { createZodDto } from 'nestjs-zod'

import { tenantSchema } from '@/modules/tenancy/tenant.schema'

export class TenantDto extends createZodDto(tenantSchema) {}
