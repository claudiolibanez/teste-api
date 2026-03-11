import net from 'node:net'

import { Injectable } from '@nestjs/common'

import { EnvService } from '@/modules/env/env.service'
import { LoggerService } from '@/modules/logger/logger.service'
import { PrismaService } from '@/modules/prisma/prisma.service'
import { TenancyService } from '@/modules/tenancy/tenancy.service'

export interface DependencyStatus {
  status: 'up' | 'down'
  latencyMs: number
  error?: string
}

export interface HealthCheckResponse {
  status: 'ok' | 'degraded'
  timestamp: string
  tenancy: ReturnType<TenancyService['getContext']>
  dependencies: {
    postgres: DependencyStatus
    redis: DependencyStatus
    rabbitmq: DependencyStatus
  }
}

@Injectable()
export class HealthService {
  constructor(
    private readonly envService: EnvService,
    private readonly prismaService: PrismaService,
    private readonly tenancyService: TenancyService,
    private readonly logger: LoggerService,
  ) {}

  async check(): Promise<HealthCheckResponse> {
    const [postgres, redis, rabbitmq] = await Promise.all([
      this.checkPostgres(),
      this.checkRedis(),
      this.checkRabbitMq(),
    ])

    const dependencies = { postgres, redis, rabbitmq }
    const allUp = Object.values(dependencies).every(
      (dependency) => dependency.status === 'up',
    )

    return {
      status: allUp ? 'ok' : 'degraded',
      timestamp: new Date().toISOString(),
      tenancy: this.tenancyService.getContext(),
      dependencies,
    }
  }

  private async checkPostgres(): Promise<DependencyStatus> {
    const startedAt = Date.now()

    try {
      await this.prismaService.$queryRawUnsafe('SELECT 1')

      return {
        status: 'up',
        latencyMs: Date.now() - startedAt,
      }
    } catch (error) {
      const status: DependencyStatus = {
        status: 'down',
        latencyMs: Date.now() - startedAt,
        error: this.normalizeError(error),
      }

      this.logger.warn('Healthcheck dependency failure', {
        dependency: 'postgres',
        ...status,
      })

      return status
    }
  }

  private async checkRedis(): Promise<DependencyStatus> {
    const host = this.envService.get('REDIS_HOST')
    const port = this.envService.get('REDIS_PORT')

    return this.checkTcp('redis', host, port)
  }

  private async checkRabbitMq(): Promise<DependencyStatus> {
    const host = this.envService.get('RABBITMQ_HOST')
    const port = this.envService.get('RABBITMQ_PORT')

    return this.checkTcp('rabbitmq', host, port)
  }

  private checkTcp(dependency: string, host: string, port: number) {
    const timeoutMs = this.envService.get('HEALTHCHECK_TIMEOUT_MS')
    const startedAt = Date.now()

    return new Promise<DependencyStatus>((resolve) => {
      const socket = net.createConnection({ host, port })

      socket.setTimeout(timeoutMs)

      socket.once('connect', () => {
        socket.end()
        resolve({
          status: 'up',
          latencyMs: Date.now() - startedAt,
        })
      })

      socket.once('timeout', () => {
        socket.destroy()

        const status: DependencyStatus = {
          status: 'down',
          latencyMs: Date.now() - startedAt,
          error: `timeout after ${timeoutMs}ms`,
        }

        this.logger.warn('Healthcheck dependency timeout', {
          dependency,
          host,
          port,
          ...status,
        })

        resolve(status)
      })

      socket.once('error', (error) => {
        socket.destroy()

        const status: DependencyStatus = {
          status: 'down',
          latencyMs: Date.now() - startedAt,
          error: this.normalizeError(error),
        }

        this.logger.warn('Healthcheck dependency failure', {
          dependency,
          host,
          port,
          ...status,
        })

        resolve(status)
      })
    })
  }

  private normalizeError(
    error: Error | string | number | boolean | null | Record<string, string>,
  ) {
    if (error instanceof Error) {
      return error.message
    }

    if (typeof error === 'string') {
      return error
    }

    if (typeof error === 'number' || typeof error === 'boolean') {
      return `${error}`
    }

    if (error === null) {
      return 'null'
    }

    return JSON.stringify(error)
  }
}
