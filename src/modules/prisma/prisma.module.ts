import { Global, Module } from '@nestjs/common'

import { EnvModule } from '@/modules/env/env.module'
import { PrismaService } from '@/modules/prisma/prisma.service'

@Global()
@Module({
  imports: [EnvModule],
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
