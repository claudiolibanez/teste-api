import { createHash } from 'node:crypto'

import { Injectable } from '@nestjs/common'

import { RequestContextService } from '@/common/context/request-context.service'
import { AppHttpException } from '@/common/errors/app-http.exception'
import { CacheService } from '@/modules/cache/cache.service'
import { EnvService } from '@/modules/env/env.service'
import type {
  IdempotencyRecord,
  ReserveIdempotencyInput,
  ReserveIdempotencyResult,
} from '@/modules/idempotency/idempotency.types'
import { LoggerService } from '@/modules/logger/logger.service'

@Injectable()
export class IdempotencyService {
  constructor(
    private readonly cacheService: CacheService,
    private readonly envService: EnvService,
    private readonly logger: LoggerService,
    private readonly requestContext: RequestContextService,
  ) {}

  async reserve(
    input: ReserveIdempotencyInput,
  ): Promise<ReserveIdempotencyResult> {
    const now = new Date().toISOString()
    const fingerprint = this.buildFingerprint(input.fingerprintSource)
    const cacheKey = this.buildCacheKey(input.scope, input.key)

    const record: IdempotencyRecord = {
      key: input.key,
      scope: input.scope,
      fingerprint,
      state: 'in_progress',
      createdAt: now,
      updatedAt: now,
    }

    const reserved = await this.cacheService.setIfNotExistsJson(
      cacheKey,
      record,
      this.envService.get('IDEMPOTENCY_IN_PROGRESS_TTL_SECONDS'),
    )

    if (reserved) {
      return { status: 'reserved', record }
    }

    const existing =
      await this.cacheService.getJson<IdempotencyRecord>(cacheKey)
    if (!existing) {
      return { status: 'in_progress', record }
    }

    if (existing.fingerprint !== fingerprint) {
      throw new AppHttpException(409, {
        code: 'IDEMPOTENCY_KEY_REUSED_WITH_DIFFERENT_PAYLOAD',
        message:
          'A mesma chave de idempotência não pode ser usada com payload diferente.',
        details: {
          key: input.key,
          scope: input.scope,
        },
      })
    }

    if (existing.state === 'completed') {
      return { status: 'replayed', record: existing }
    }

    return { status: 'in_progress', record: existing }
  }

  async complete(
    key: string,
    scope: string,
    fingerprintSource: unknown,
    responseCode: number,
    responseBody: unknown,
  ) {
    const cacheKey = this.buildCacheKey(scope, key)
    const now = new Date().toISOString()
    const record: IdempotencyRecord = {
      key,
      scope,
      fingerprint: this.buildFingerprint(fingerprintSource),
      state: 'completed',
      responseCode,
      responseBody,
      createdAt: now,
      updatedAt: now,
    }

    await this.cacheService.setJson(
      cacheKey,
      record,
      this.envService.get('IDEMPOTENCY_COMPLETED_TTL_SECONDS'),
    )

    this.logger.debug('IdempotencyService.completed', {
      key,
      scope,
      responseCode,
    })
  }

  async fail(
    key: string,
    scope: string,
    fingerprintSource: unknown,
    errorMessage?: string,
  ) {
    const cacheKey = this.buildCacheKey(scope, key)
    const now = new Date().toISOString()
    const record: IdempotencyRecord = {
      key,
      scope,
      fingerprint: this.buildFingerprint(fingerprintSource),
      state: 'failed',
      errorMessage,
      createdAt: now,
      updatedAt: now,
    }

    await this.cacheService.setJson(
      cacheKey,
      record,
      this.envService.get('IDEMPOTENCY_FAILED_TTL_SECONDS'),
    )

    this.logger.warn('IdempotencyService.failed', {
      key,
      scope,
      errorMessage,
    })
  }

  async get(key: string, scope: string) {
    return this.cacheService.getJson<IdempotencyRecord>(
      this.buildCacheKey(scope, key),
    )
  }

  async clear(key: string, scope: string) {
    await this.cacheService.deleteKey(this.buildCacheKey(scope, key))
  }

  getScopeFromRequestContext() {
    const context = this.requestContext.require()
    if (context.scope === 'tenant') {
      if (!context.tenantId) {
        throw new AppHttpException(400, {
          code: 'TENANT_CONTEXT_REQUIRED',
          message: 'Tenant não identificado no contexto da requisição.',
        })
      }

      return `tenant:${context.tenantId}`
    }

    return 'platform'
  }

  private buildCacheKey(scope: string, key: string) {
    const prefix = this.envService.get('IDEMPOTENCY_KEY_PREFIX')
    return `${prefix}:${scope}:${key}`
  }

  private buildFingerprint(value: unknown) {
    const raw = typeof value === 'string' ? value : JSON.stringify(value)
    return createHash('sha256').update(raw).digest('hex')
  }
}
