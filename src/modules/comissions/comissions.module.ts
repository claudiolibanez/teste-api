import { Module } from '@nestjs/common'

import { BaseComissionsModule } from '@/modules/base-comissions/base-comissions.module'
import { ComissionsController } from '@/modules/comissions/comissions.controller'
import { ComissionsService } from '@/modules/comissions/comissions.service'
import { MessageBrokerModule } from '@/modules/message-broker/message-broker.module'
import { PrismaModule } from '@/modules/prisma/prisma.module'
import { TenancyModule } from '@/modules/tenancy/tenancy.module'

@Module({
  imports: [
    PrismaModule,
    TenancyModule,
    BaseComissionsModule,
    MessageBrokerModule,
  ],
  controllers: [ComissionsController],
  providers: [ComissionsService],
  exports: [ComissionsService],
})
export class ComissionsModule {}
