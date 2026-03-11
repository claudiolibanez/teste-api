import { Global, Module } from '@nestjs/common'

import { CacheService } from '@/modules/cache/cache.service'
import { EnvModule } from '@/modules/env/env.module'

@Global()
@Module({
  imports: [EnvModule],
  providers: [CacheService],
  exports: [CacheService],
})
export class CacheModule {}
