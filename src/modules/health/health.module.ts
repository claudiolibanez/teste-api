import { Module } from '@nestjs/common'

import { EnvModule } from '@/modules/env/env.module'
import { HealthController } from '@/modules/health/health.controller'
import { HealthService } from '@/modules/health/health.service'
import { PrismaModule } from '@/modules/prisma/prisma.module'
import { TenancyModule } from '@/modules/tenancy/tenancy.module'

@Module({
  imports: [EnvModule, PrismaModule, TenancyModule],
  controllers: [HealthController],
  providers: [HealthService],
  exports: [HealthService],
})
export class HealthModule {}
