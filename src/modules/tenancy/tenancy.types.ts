export type TenancyScope = 'platform' | 'tenant'

export interface TenancyContext {
  scopes: TenancyScope[]
  host: string | null
  subdomain: string | null
  tenantId: string | null
  tenantSlug: string | null
  isPlatform: boolean
}
