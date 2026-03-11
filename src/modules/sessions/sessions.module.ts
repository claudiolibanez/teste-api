import { Module } from '@nestjs/common'

import { CacheModule } from '@/modules/cache/cache.module'
import { MessageBrokerModule } from '@/modules/message-broker/message-broker.module'
import { PrismaModule } from '@/modules/prisma/prisma.module'
import { SessionsController } from '@/modules/sessions/sessions.controller'
import { SessionsService } from '@/modules/sessions/sessions.service'

@Module({
  imports: [PrismaModule, CacheModule, MessageBrokerModule],
  controllers: [SessionsController],
  providers: [SessionsService],
  exports: [SessionsService],
})
export class SessionsModule {}
