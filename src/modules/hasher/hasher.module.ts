import { Module } from '@nestjs/common'

import { HasherService } from '@/modules/hasher/hasher.service'

@Module({
  providers: [HasherService],
  exports: [HasherService],
})
export class HasherModule {}
