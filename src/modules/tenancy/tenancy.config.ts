import { EnvService } from '@/modules/env/env.service'

export function buildTenancyConfig(env: EnvService) {
  const rootDomain = env.get('TENANCY_ROOT_DOMAIN').trim().toLowerCase()

  const reservedSubdomains = new Set(
    env
      .get('TENANCY_RESERVED_SUBDOMAINS')
      .split(',')
      .map((value) => value.trim().toLowerCase())
      .filter(Boolean),
  )

  return {
    rootDomain,
    reservedSubdomains,
    cacheTtlMs: env.get('TENANCY_CACHE_TTL_MS'),
    trustProxy: env.get('TENANCY_TRUST_PROXY'),
  }
}
