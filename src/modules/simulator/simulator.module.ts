import { Module } from '@nestjs/common'

import { PricingEngineModule } from '@/modules/pricing-engine/pricing-engine.module'
import { PrismaModule } from '@/modules/prisma/prisma.module'
import { SimulatorController } from '@/modules/simulator/simulator.controller'
import { SimulatorService } from '@/modules/simulator/simulator.service'

@Module({
  imports: [PrismaModule, PricingEngineModule],
  controllers: [SimulatorController],
  providers: [SimulatorService],
  exports: [SimulatorService],
})
export class SimulatorModule {}
