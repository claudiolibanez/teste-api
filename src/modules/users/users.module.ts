import { Module } from '@nestjs/common'

import { CacheModule } from '@/modules/cache/cache.module'
import { HasherModule } from '@/modules/hasher/hasher.module'
import { MessageBrokerModule } from '@/modules/message-broker/message-broker.module'
import { PrismaModule } from '@/modules/prisma/prisma.module'
import { TenancyModule } from '@/modules/tenancy/tenancy.module'
import { UsersController } from '@/modules/users/users.controller'
import { UsersService } from '@/modules/users/users.service'

@Module({
  imports: [
    PrismaModule,
    TenancyModule,
    HasherModule,
    CacheModule,
    MessageBrokerModule,
  ],
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
