import { AsyncLocalStorage } from 'node:async_hooks'

import { Injectable } from '@nestjs/common'

import type { RequestContext } from '@/common/context/request-context.types'

@Injectable()
export class RequestContextService {
  private readonly als = new AsyncLocalStorage<RequestContext>()

  run<T>(ctx: RequestContext, fn: () => T): T {
    return this.als.run(ctx, fn)
  }

  get() {
    return this.als.getStore()
  }

  require() {
    const ctx = this.als.getStore()

    if (!ctx) {
      throw new Error('REQUEST_CONTEXT_NOT_INITIALIZED')
    }

    return ctx
  }

  set(patch: Partial<RequestContext>) {
    Object.assign(this.require(), patch)
  }
}
