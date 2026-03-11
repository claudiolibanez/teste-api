import {
  Injectable,
  type OnModuleDestroy,
  type OnModuleInit,
} from '@nestjs/common'
import { createClient } from 'redis'

import { EnvService } from '@/modules/env/env.service'
import { LoggerService } from '@/modules/logger/logger.service'

@Injectable()
export class CacheService implements OnModuleInit, OnModuleDestroy {
  private client: ReturnType<typeof createClient> | null = null

  constructor(
    private readonly envService: EnvService,
    private readonly logger: LoggerService,
  ) {}

  async onModuleInit() {
    if (!this.isRadisProvider()) {
      this.logger.warn('CacheService.unsupportedProvider', {
        provider: this.envService.get('CACHE_PROVIDER'),
      })
      return
    }

    const host = this.envService.get('REDIS_HOST')
    const port = this.envService.get('REDIS_PORT')
    const password = this.envService.get('REDIS_PASSWORD')

    const url = `redis://:${encodeURIComponent(password)}@${host}:${port}`
    const client = createClient({ url })

    client.on('error', (error) => {
      this.logger.warn('CacheService.redisError', String(error))
    })

    try {
      await client.connect()
      this.client = client
      this.logger.log('CacheService.connected', { host, port })
    } catch (error) {
      this.client = null
      this.logger.warn('CacheService.connectFailed', String(error))
    }
  }

  async onModuleDestroy() {
    if (!this.client) {
      return
    }

    await this.client.quit()
    this.client = null
  }

  async getJson<T>(key: string): Promise<T | null> {
    if (!this.isRadisProvider()) {
      return null
    }

    if (!this.client) {
      return null
    }

    const value = await this.client.get(key)
    if (!value) {
      return null
    }

    return JSON.parse(value) as T
  }

  async setJson(key: string, value: unknown, ttlSeconds: number) {
    if (!this.isRadisProvider()) {
      return
    }

    if (!this.client) {
      return
    }

    await this.client.set(key, JSON.stringify(value), {
      EX: ttlSeconds,
    })
  }

  async setIfNotExistsJson(
    key: string,
    value: unknown,
    ttlSeconds: number,
  ): Promise<boolean> {
    if (!this.isRadisProvider()) {
      return false
    }

    if (!this.client) {
      return false
    }

    const result = await this.client.set(key, JSON.stringify(value), {
      EX: ttlSeconds,
      NX: true,
    })

    return result === 'OK'
  }

  async deleteKey(key: string) {
    if (!this.isRadisProvider()) {
      return
    }

    if (!this.client) {
      return
    }

    await this.client.del(key)
  }

  async deleteByPrefix(prefix: string) {
    if (!this.isRadisProvider()) {
      return
    }

    if (!this.client) {
      return
    }

    const keys: string[] = []
    for await (const key of this.client.scanIterator({
      MATCH: `${prefix}*`,
      COUNT: 100,
    })) {
      if (Array.isArray(key)) {
        keys.push(...key)
      } else {
        keys.push(key)
      }
    }

    if (keys.length === 0) {
      return
    }

    await this.client.del(keys)
  }

  private isRadisProvider() {
    return this.envService.get('CACHE_PROVIDER') === 'radis'
  }
}
