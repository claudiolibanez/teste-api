import { Global, Module } from '@nestjs/common'

import { EnvModule } from '@/modules/env/env.module'
import { LoggerService } from '@/modules/logger/logger.service'

@Global()
@Module({
  imports: [EnvModule],
  providers: [LoggerService],
  exports: [LoggerService],
})
export class LoggerModule {}
