import { Module } from '@nestjs/common'

import { HasherModule } from '@/modules/hasher/hasher.module'
import { LoggerModule } from '@/modules/logger/logger.module'
import { ManagerCodeModule } from '@/modules/manager-code/manager-code.module'
import { MessageBrokerModule } from '@/modules/message-broker/message-broker.module'
import { OnboardingController } from '@/modules/onboarding/onboarding.controller'
import { OnboardingService } from '@/modules/onboarding/onboarding.service'
import { PrismaModule } from '@/modules/prisma/prisma.module'
import { TenancyModule } from '@/modules/tenancy/tenancy.module'

@Module({
  imports: [
    PrismaModule,
    TenancyModule,
    HasherModule,
    ManagerCodeModule,
    MessageBrokerModule,
    LoggerModule,
  ],
  controllers: [OnboardingController],
  providers: [OnboardingService],
  exports: [OnboardingService],
})
export class OnboardingModule {}
