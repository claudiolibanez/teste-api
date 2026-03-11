import { Module } from '@nestjs/common'

import { PrismaModule } from '@/modules/prisma/prisma.module'
import { TenantsController } from '@/modules/tenants/tenants.controller'
import { TenantsService } from '@/modules/tenants/tenants.service'

@Module({
  imports: [PrismaModule],
  controllers: [TenantsController],
  providers: [TenantsService],
  exports: [TenantsService],
})
export class TenantsModule {}
