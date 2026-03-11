import { Module } from '@nestjs/common'

import { BaseComissionsService } from '@/modules/base-comissions/base-comissions.service'
import { PrismaModule } from '@/modules/prisma/prisma.module'

@Module({
  imports: [PrismaModule],
  providers: [BaseComissionsService],
  exports: [BaseComissionsService],
})
export class BaseComissionsModule {}
