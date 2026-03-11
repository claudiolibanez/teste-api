import {
  Injectable,
  type LoggerService as NestLoggerService,
} from '@nestjs/common'
import pino, { type Logger as PinoLogger } from 'pino'

import { EnvService } from '@/modules/env/env.service'

@Injectable()
export class LoggerService implements NestLoggerService {
  private readonly logger: PinoLogger

  constructor(private readonly env: EnvService) {
    const logLevel = this.env.get('LOG_ENABLED')
      ? this.env.get('LOG_LEVEL')
      : 'silent'
    const usePretty = this.env.get('LOG_PRETTY')
    const isDevLike = ['development', 'test'].includes(this.env.get('NODE_ENV'))

    this.logger = pino({
      level: logLevel,
      base: {
        service: this.env.get('APP_NAME'),
        env: this.env.get('NODE_ENV'),
      },
      timestamp: pino.stdTimeFunctions.isoTime,
      transport:
        usePretty && isDevLike
          ? {
              target: 'pino-pretty',
              options: {
                colorize: true,
                translateTime: 'SYS:standard',
                ignore: 'pid,hostname',
                singleLine: false,
              },
            }
          : undefined,
      redact: {
        paths: [
          'req.headers.authorization',
          'req.headers.cookie',
          'password',
          'token',
          '*.password',
          '*.token',
        ],
        remove: true,
      },
    })
  }

  log(message: unknown, ...optionalParams: unknown[]) {
    this.logger.info(this.withContext(optionalParams), this.stringify(message))
  }

  error(message: unknown, ...optionalParams: unknown[]) {
    const metadata = this.withContext(optionalParams)

    if (message instanceof Error) {
      this.logger.error(
        {
          ...metadata,
          err: {
            name: message.name,
            message: message.message,
            stack: message.stack,
            cause: message.cause,
          },
        },
        message.message,
      )
      return
    }

    this.logger.error(metadata, this.stringify(message))
  }

  warn(message: unknown, ...optionalParams: unknown[]) {
    this.logger.warn(this.withContext(optionalParams), this.stringify(message))
  }

  debug(message: unknown, ...optionalParams: unknown[]) {
    this.logger.debug(this.withContext(optionalParams), this.stringify(message))
  }

  verbose(message: unknown, ...optionalParams: unknown[]) {
    this.logger.trace(this.withContext(optionalParams), this.stringify(message))
  }

  child(bindings: Record<string, unknown>) {
    return this.logger.child(bindings)
  }

  private withContext(optionalParams: unknown[]) {
    if (optionalParams.length === 0) {
      return undefined
    }

    const [first, second, ...rest] = optionalParams
    const stack = typeof first === 'string' ? first : undefined
    const context = typeof second === 'string' ? second : undefined
    const extra =
      rest.length > 0 ? rest : typeof first === 'object' ? [first] : []

    return {
      ...(context ? { context } : {}),
      ...(stack ? { stack } : {}),
      ...(extra.length > 0 ? { extra } : {}),
    }
  }

  private stringify(message: unknown) {
    if (message instanceof Error) {
      return message.message
    }

    return typeof message === 'string' ? message : JSON.stringify(message)
  }
}
