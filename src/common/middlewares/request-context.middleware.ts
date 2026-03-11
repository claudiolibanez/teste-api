import { randomUUID } from 'node:crypto'

import { Injectable, type NestMiddleware } from '@nestjs/common'
import type { NextFunction, Request, Response } from 'express'

import { RequestContextService } from '@/common/context/request-context.service'

@Injectable()
export class RequestContextMiddleware implements NestMiddleware {
  constructor(private readonly ctx: RequestContextService) {}

  use(req: Request, res: Response, next: NextFunction) {
    const headerCorrelationId = req.header('x-correlation-id')
    const correlationId = headerCorrelationId?.trim() || randomUUID()

    this.ctx.run(
      {
        correlationId,
        scope: 'platform',
      },
      () => {
        res.setHeader('x-correlation-id', correlationId)
        next()
      },
    )
  }
}
