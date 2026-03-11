import { Module } from '@nestjs/common'

import { PixKeysController } from '@/modules/pix-keys/pix-keys.controller'
import { PixKeysService } from '@/modules/pix-keys/pix-keys.service'
import { PrismaModule } from '@/modules/prisma/prisma.module'
import { TenancyModule } from '@/modules/tenancy/tenancy.module'

@Module({
  imports: [PrismaModule, TenancyModule],
  controllers: [PixKeysController],
  providers: [PixKeysService],
  exports: [PixKeysService],
})
export class PixKeysModule {}
