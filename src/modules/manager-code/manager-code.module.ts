import { Module } from '@nestjs/common'

import { LoggerModule } from '@/modules/logger/logger.module'
import { ManagerCodeController } from '@/modules/manager-code/manager-code.controller'
import { ManagerCodeService } from '@/modules/manager-code/manager-code.service'
import { MessageBrokerModule } from '@/modules/message-broker/message-broker.module'
import { PrismaModule } from '@/modules/prisma/prisma.module'
import { TenancyModule } from '@/modules/tenancy/tenancy.module'

@Module({
  imports: [PrismaModule, TenancyModule, MessageBrokerModule, LoggerModule],
  controllers: [ManagerCodeController],
  providers: [ManagerCodeService],
  exports: [ManagerCodeService],
})
export class ManagerCodeModule {}
