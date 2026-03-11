import { z } from 'zod'

export const listSessionsQuerySchema = z.object({
  userId: z.string().uuid().optional(),
})

export const revokeSessionParamsSchema = z.object({
  id: z.string().uuid(),
})

export type ListSessionsQuery = z.infer<typeof listSessionsQuerySchema>
export type RevokeSessionParams = z.infer<typeof revokeSessionParamsSchema>
