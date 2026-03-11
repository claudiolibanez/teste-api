import { Module } from '@nestjs/common'

import { MovementsController } from '@/modules/movements/movements.controller'
import { MovementsService } from '@/modules/movements/movements.service'
import { PrismaModule } from '@/modules/prisma/prisma.module'

@Module({
  imports: [PrismaModule],
  controllers: [MovementsController],
  providers: [MovementsService],
  exports: [MovementsService],
})
export class MovementsModule {}
