import type { INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import request from 'supertest'
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'

import { HealthController } from '@/modules/health/health.controller'
import { HealthService } from '@/modules/health/health.service'

describe('Health e2e', () => {
  let app: INestApplication
  let httpServer: ReturnType<INestApplication['getHttpServer']>

  const healthService = {
    check: vi.fn(),
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [{ provide: HealthService, useValue: healthService }],
    }).compile()

    app = moduleRef.createNestApplication()
    await app.init()
    httpServer = app.getHttpServer()
  })

  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterAll(async () => {
    await app.close()
  })

  it('should be able to return health status via GET /health', async () => {
    healthService.check.mockResolvedValueOnce({
      status: 'ok',
      timestamp: '2026-03-10T00:00:00.000Z',
      tenancy: {
        scopes: ['platform'],
        host: 'backoffice.localhost',
        subdomain: 'backoffice',
        tenantId: null,
        tenantSlug: null,
        isPlatform: true,
      },
      dependencies: {
        postgres: { status: 'up', latencyMs: 3 },
        redis: { status: 'up', latencyMs: 2 },
        rabbitmq: { status: 'up', latencyMs: 2 },
      },
    })

    const response = await request(httpServer).get('/health').expect(200)

    expect(response.body.status).toBe('ok')
    expect(response.body.dependencies.postgres.status).toBe('up')
    expect(healthService.check).toHaveBeenCalledTimes(1)
  })
})
