import { Module } from '@nestjs/common'

import { BoletoController } from '@/modules/boleto/boleto.controller'
import { BoletoService } from '@/modules/boleto/boleto.service'
import { PrismaModule } from '@/modules/prisma/prisma.module'

@Module({
  imports: [PrismaModule],
  controllers: [BoletoController],
  providers: [BoletoService],
  exports: [BoletoService],
})
export class BoletoModule {}
