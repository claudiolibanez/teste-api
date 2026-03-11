import { describe, expect, it } from 'vitest'

import { updateTenantLegalSettingsSchema } from '@/modules/settings/schemas/settings.schema'

describe('updateTenantLegalSettingsSchema', () => {
  it('should be reject update payload without legal fields', () => {
    const result = updateTenantLegalSettingsSchema.safeParse({
      tenantId: '11111111-1111-4111-8111-111111111111',
    })

    expect(result.success).toBe(false)
  })

  it('should be allow partial update with one legal field', () => {
    const result = updateTenantLegalSettingsSchema.safeParse({
      termsOfUse: 'Tenant terms',
    })

    expect(result.success).toBe(true)
  })
})
