import { Module } from '@nestjs/common'

import { AccountsController } from '@/modules/accounts/accounts.controller'
import { AccountsService } from '@/modules/accounts/accounts.service'
import { CacheModule } from '@/modules/cache/cache.module'
import { MessageBrokerModule } from '@/modules/message-broker/message-broker.module'
import { PrismaModule } from '@/modules/prisma/prisma.module'
import { TenancyModule } from '@/modules/tenancy/tenancy.module'

@Module({
  imports: [PrismaModule, TenancyModule, CacheModule, MessageBrokerModule],
  controllers: [AccountsController],
  providers: [AccountsService],
  exports: [AccountsService],
})
export class AccountsModule {}
