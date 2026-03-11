import { Module } from '@nestjs/common'

import { EnvModule } from '@/modules/env/env.module'
import { SwaggerService } from '@/modules/swagger/swagger.service'

@Module({
  imports: [EnvModule],
  providers: [SwaggerService],
  exports: [SwaggerService],
})
export class SwaggerModule {}
