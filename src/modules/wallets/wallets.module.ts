import { Module } from '@nestjs/common'

import { PrismaModule } from '@/modules/prisma/prisma.module'
import { TenancyModule } from '@/modules/tenancy/tenancy.module'
import { WalletsController } from '@/modules/wallets/wallets.controller'
import { WalletsService } from '@/modules/wallets/wallets.service'

@Module({
  imports: [PrismaModule, TenancyModule],
  controllers: [WalletsController],
  providers: [WalletsService],
  exports: [WalletsService],
})
export class WalletsModule {}
