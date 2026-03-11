import { HttpException } from '@nestjs/common'

interface AppErrorBody {
  code: string
  message: string
  details?: Record<string, unknown>
}

export class AppHttpException extends HttpException {
  constructor(statusCode: number, body: AppErrorBody) {
    super(body, statusCode)
  }
}
