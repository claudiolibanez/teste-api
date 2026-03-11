import { Module } from '@nestjs/common'

import { PrismaModule } from '@/modules/prisma/prisma.module'
import { SettingsController } from '@/modules/settings/settings.controller'
import { SettingsService } from '@/modules/settings/settings.service'
import { TenancyModule } from '@/modules/tenancy/tenancy.module'

@Module({
  imports: [PrismaModule, TenancyModule],
  controllers: [SettingsController],
  providers: [SettingsService],
  exports: [SettingsService],
})
export class SettingsModule {}
