import { Global, Module } from '@nestjs/common'

import { CacheModule } from '@/modules/cache/cache.module'
import { EnvModule } from '@/modules/env/env.module'
import { IdempotencyService } from '@/modules/idempotency/idempotency.service'
import { TenancyModule } from '@/modules/tenancy/tenancy.module'

@Global()
@Module({
  imports: [CacheModule, EnvModule, TenancyModule],
  providers: [IdempotencyService],
  exports: [IdempotencyService],
})
export class IdempotencyModule {}
