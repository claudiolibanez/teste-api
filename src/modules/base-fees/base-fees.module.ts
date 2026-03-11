import { Module } from '@nestjs/common'

import { BaseFeesService } from '@/modules/base-fees/base-fees.service'
import { PrismaModule } from '@/modules/prisma/prisma.module'

@Module({
  imports: [PrismaModule],
  providers: [BaseFeesService],
  exports: [BaseFeesService],
})
export class BaseFeesModule {}
