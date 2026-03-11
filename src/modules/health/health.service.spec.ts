import { EventEmitter } from 'node:events'

import { Test } from '@nestjs/testing'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { EnvService } from '@/modules/env/env.service'
import { HealthService } from '@/modules/health/health.service'
import { LoggerService } from '@/modules/logger/logger.service'
import { PrismaService } from '@/modules/prisma/prisma.service'
import { TenancyService } from '@/modules/tenancy/tenancy.service'

const { createConnectionMock } = vi.hoisted(() => ({
  createConnectionMock: vi.fn(),
}))

vi.mock('node:net', () => ({
  default: {
    createConnection: createConnectionMock,
  },
  createConnection: createConnectionMock,
}))

class FakeSocket extends EventEmitter {
  setTimeout() {
    return this
  }

  end() {
    return this
  }

  destroy() {
    return this
  }
}

describe('HealthService', () => {
  const envService = {
    get: vi.fn(),
  }

  const prismaService = {
    $queryRawUnsafe: vi.fn(),
  }

  const tenancyService = {
    getContext: vi.fn(),
  }

  const logger = {
    warn: vi.fn(),
  }

  let service: HealthService

  beforeEach(() => {
    vi.clearAllMocks()

    envService.get.mockImplementation((key: string) => {
      if (key === 'REDIS_HOST') return '127.0.0.1'
      if (key === 'REDIS_PORT') return 6379
      if (key === 'RABBITMQ_HOST') return '127.0.0.1'
      if (key === 'RABBITMQ_PORT') return 5672
      if (key === 'HEALTHCHECK_TIMEOUT_MS') return 1500
      throw new Error(`unhandled env key: ${key}`)
    })

    tenancyService.getContext.mockReturnValue({
      scopes: ['platform'],
      host: 'backoffice.localhost',
      subdomain: 'backoffice',
      tenantId: null,
      tenantSlug: null,
      isPlatform: true,
    })
  })

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        HealthService,
        { provide: EnvService, useValue: envService },
        { provide: PrismaService, useValue: prismaService },
        { provide: TenancyService, useValue: tenancyService },
        { provide: LoggerService, useValue: logger },
      ],
    })
      .overrideProvider(EnvService)
      .useValue(envService)
      .overrideProvider(PrismaService)
      .useValue(prismaService)
      .overrideProvider(TenancyService)
      .useValue(tenancyService)
      .overrideProvider(LoggerService)
      .useValue(logger)
      .compile()

    service = moduleRef.get(HealthService)
  })

  it('returns ok when postgres, redis and rabbitmq are up', async () => {
    prismaService.$queryRawUnsafe.mockResolvedValueOnce([{ '?column?': 1 }])

    createConnectionMock.mockImplementation(() => {
      const socket = new FakeSocket()
      queueMicrotask(() => {
        socket.emit('connect')
      })
      return socket
    })

    const result = await service.check()

    expect(result.status).toBe('ok')
    expect(result.dependencies.postgres.status).toBe('up')
    expect(result.dependencies.redis.status).toBe('up')
    expect(result.dependencies.rabbitmq.status).toBe('up')
    expect(result.tenancy.isPlatform).toBe(true)
  })

  it('returns degraded when postgres is down', async () => {
    prismaService.$queryRawUnsafe.mockRejectedValueOnce(
      new Error('postgres unavailable'),
    )

    createConnectionMock.mockImplementation(() => {
      const socket = new FakeSocket()
      queueMicrotask(() => {
        socket.emit('connect')
      })
      return socket
    })

    const result = await service.check()

    expect(result.status).toBe('degraded')
    expect(result.dependencies.postgres.status).toBe('down')
    expect(result.dependencies.redis.status).toBe('up')
    expect(result.dependencies.rabbitmq.status).toBe('up')
    expect(logger.warn).toHaveBeenCalled()
  })
})
