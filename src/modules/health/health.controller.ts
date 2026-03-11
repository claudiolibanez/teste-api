import { Controller, Get } from '@nestjs/common'
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger'

import { RoutePublic } from '@/modules/auth/decorators/route.public'
import {
  type HealthCheckResponse,
  HealthService,
} from '@/modules/health/health.service'

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  @RoutePublic()
  @ApiOperation({ summary: 'Verifica saúde da API e dependências' })
  @ApiOkResponse({
    description: 'Status da API, contexto de tenancy e dependências externas.',
    content: {
      'application/json': {
        examples: {
          ok: {
            value: {
              status: 'ok',
              timestamp: '2026-03-02T18:10:00.000Z',
              tenancy: {
                scopes: ['platform'],
                host: 'backoffice.localhost',
                subdomain: 'backoffice',
                tenantId: null,
                tenantSlug: null,
                isPlatform: true,
              },
              dependencies: {
                postgres: {
                  status: 'up',
                  latencyMs: 8,
                },
                redis: {
                  status: 'up',
                  latencyMs: 3,
                },
                rabbitmq: {
                  status: 'up',
                  latencyMs: 4,
                },
              },
            },
          },
          degraded: {
            value: {
              status: 'degraded',
              timestamp: '2026-03-02T18:11:00.000Z',
              tenancy: {
                scopes: ['tenant'],
                host: 'demo.localhost',
                subdomain: 'demo',
                tenantId: '1e87da8d-a434-4f16-8ca9-586fce9dd45d',
                tenantSlug: 'demo',
                isPlatform: false,
              },
              dependencies: {
                postgres: {
                  status: 'up',
                  latencyMs: 6,
                },
                redis: {
                  status: 'down',
                  latencyMs: 1500,
                  error: 'timeout after 1500ms',
                },
                rabbitmq: {
                  status: 'up',
                  latencyMs: 5,
                },
              },
            },
          },
        },
      },
    },
  })
  check(): Promise<HealthCheckResponse> {
    return this.healthService.check()
  }
}
