import { Module } from '@nestjs/common'

import { BaseFeesModule } from '@/modules/base-fees/base-fees.module'
import { FeesController } from '@/modules/fees/fees.controller'
import { FeesService } from '@/modules/fees/fees.service'
import { MessageBrokerModule } from '@/modules/message-broker/message-broker.module'
import { PrismaModule } from '@/modules/prisma/prisma.module'
import { TenancyModule } from '@/modules/tenancy/tenancy.module'

@Module({
  imports: [PrismaModule, TenancyModule, BaseFeesModule, MessageBrokerModule],
  controllers: [FeesController],
  providers: [FeesService],
  exports: [FeesService],
})
export class FeesModule {}
