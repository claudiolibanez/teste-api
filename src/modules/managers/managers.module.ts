import { Module } from '@nestjs/common'

import { HasherModule } from '@/modules/hasher/hasher.module'
import { ManagersController } from '@/modules/managers/managers.controller'
import { ManagersService } from '@/modules/managers/managers.service'
import { PrismaModule } from '@/modules/prisma/prisma.module'

@Module({
  imports: [PrismaModule, HasherModule],
  controllers: [ManagersController],
  providers: [ManagersService],
  exports: [ManagersService],
})
export class ManagersModule {}
