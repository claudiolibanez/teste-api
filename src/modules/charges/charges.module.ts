import { Module } from '@nestjs/common'

import { ChargesController } from '@/modules/charges/charges.controller'
import { ChargesService } from '@/modules/charges/charges.service'
import { PrismaModule } from '@/modules/prisma/prisma.module'
import { TenancyModule } from '@/modules/tenancy/tenancy.module'

@Module({
  imports: [PrismaModule, TenancyModule],
  controllers: [ChargesController],
  providers: [ChargesService],
  exports: [ChargesService],
})
export class ChargesModule {}
