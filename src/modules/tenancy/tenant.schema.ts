import { z } from 'zod'

export const tenantSchema = z.object({
  id: z.string().uuid(),
  slug: z.string().min(2).max(63),
  status: z.enum(['ACTIVE', 'INACTIVE', 'SUSPENDED']),
  name: z.string().min(1).max(120),
  createdAt: z.coerce.date().optional(),
})

export type Tenant = z.infer<typeof tenantSchema>
