import { Module } from '@nestjs/common'
import { APP_GUARD } from '@nestjs/core'
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler'

import { EnvModule } from '@/modules/env/env.module'
import { EnvService } from '@/modules/env/env.service'

@Module({
  imports: [
    EnvModule,
    ThrottlerModule.forRootAsync({
      inject: [EnvService],
      useFactory: (env: EnvService) => [
        {
          ttl: env.get('RATE_LIMIT_TTL_SECONDS') * 1000,
          limit: env.get('RATE_LIMIT_LIMIT'),
        },
      ],
    }),
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class RateLimitModule {}
