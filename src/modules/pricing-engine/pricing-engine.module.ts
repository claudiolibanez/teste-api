import { Module } from '@nestjs/common'

import { BaseComissionsModule } from '@/modules/base-comissions/base-comissions.module'
import { BaseFeesModule } from '@/modules/base-fees/base-fees.module'
import { PricingEngineService } from '@/modules/pricing-engine/pricing-engine.service'

@Module({
  imports: [BaseFeesModule, BaseComissionsModule],
  providers: [PricingEngineService],
  exports: [PricingEngineService],
})
export class PricingEngineModule {}
