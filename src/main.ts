import { ConfigService } from '@nestjs/config'
import { NestFactory } from '@nestjs/core'

import { AppModule } from '@/app.module'
import type { Env } from '@/modules/env/env.schema'
import { LoggerService } from '@/modules/logger/logger.service'
import { SwaggerService } from '@/modules/swagger/swagger.service'

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bufferLogs: true })

  const allowedOriginPatterns = [
    /^https?:\/\/backoffice\.[a-z0-9.-]+$/i,
    /^https?:\/\/[a-z0-9-]+\.tenant\.[a-z0-9.-]+$/i,
    /^https?:\/\/localhost(?::\d+)?$/i,
    /^https?:\/\/127\.0\.0\.1(?::\d+)?$/i,
  ]

  app.enableCors({
    origin: (origin, callback) => {
      if (!origin) {
        callback(null, true)
        return
      }

      const isAllowed = allowedOriginPatterns.some((pattern) =>
        pattern.test(origin),
      )

      callback(isAllowed ? null : new Error('Not allowed by CORS'), isAllowed)
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })

  const loggerService = app.get(LoggerService)
  app.useLogger(loggerService)

  const swaggerService = app.get(SwaggerService)
  swaggerService.setup(app)

  const configService = app.get<ConfigService<Env, true>>(ConfigService)
  const port = configService.get('PORT', { infer: true })
  const apiPrefix = configService.get('API_PREFIX', { infer: true })

  app.setGlobalPrefix(apiPrefix)

  await app.listen(port)
}

void bootstrap()
