export type RequestScope = 'platform' | 'tenant'

export interface RequestContext {
  correlationId: string
  scope: RequestScope
  host?: string
  subdomain?: string

  tenantId?: string
  tenantSlug?: string

  userId?: string
  roles?: string[]
}
