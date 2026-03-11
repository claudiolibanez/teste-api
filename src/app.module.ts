import { Module } from '@nestjs/common'

import { AccountsModule } from '@/modules/accounts/accounts.module'
import { AuthModule } from '@/modules/auth/auth.module'
import { BoletoModule } from '@/modules/boleto/boleto.module'
import { CacheModule } from '@/modules/cache/cache.module'
import { ChargesModule } from '@/modules/charges/charges.module'
import { ComissionsModule } from '@/modules/comissions/comissions.module'
import { EnvModule } from '@/modules/env/env.module'
import { FeesModule } from '@/modules/fees/fees.module'
import { HealthModule } from '@/modules/health/health.module'
import { IdempotencyModule } from '@/modules/idempotency/idempotency.module'
import { LoggerModule } from '@/modules/logger/logger.module'
import { MailerModule } from '@/modules/mailer/mailer.module'
import { ManagerCodeModule } from '@/modules/manager-code/manager-code.module'
import { ManagersModule } from '@/modules/managers/managers.module'
import { MessageBrokerModule } from '@/modules/message-broker/message-broker.module'
import { MovementsModule } from '@/modules/movements/movements.module'
import { OnboardingModule } from '@/modules/onboarding/onboarding.module'
import { PixKeysModule } from '@/modules/pix-keys/pix-keys.module'
import { PricingEngineModule } from '@/modules/pricing-engine/pricing-engine.module'
import { PrismaModule } from '@/modules/prisma/prisma.module'
import { ProfileModule } from '@/modules/profile/profile.module'
import { RateLimitModule } from '@/modules/rate-limit/rate-limit.module'
import { SessionsModule } from '@/modules/sessions/sessions.module'
import { SettingsModule } from '@/modules/settings/settings.module'
import { SimulatorModule } from '@/modules/simulator/simulator.module'
import { StorageModule } from '@/modules/storage/storage.module'
import { SwaggerModule } from '@/modules/swagger/swagger.module'
import { TenancyModule } from '@/modules/tenancy/tenancy.module'
import { TenantsModule } from '@/modules/tenants/tenants.module'
import { UsersModule } from '@/modules/users/users.module'
import { ValidationModule } from '@/modules/validation/validation.module'
import { WalletsModule } from '@/modules/wallets/wallets.module'
import { WebhookModule } from '@/modules/webhook/webhook.module'

@Module({
  imports: [
    AccountsModule,
    AuthModule,
    BoletoModule,
    EnvModule,
    PricingEngineModule,
    PixKeysModule,
    ComissionsModule,
    FeesModule,
    HealthModule,
    IdempotencyModule,
    LoggerModule,
    ManagersModule,
    ManagerCodeModule,
    MailerModule,
    MovementsModule,
    CacheModule,
    ChargesModule,
    MessageBrokerModule,
    OnboardingModule,
    ProfileModule,
    TenancyModule,
    RateLimitModule,
    SessionsModule,
    SimulatorModule,
    SettingsModule,
    StorageModule,
    ValidationModule,
    SwaggerModule,
    TenantsModule,
    PrismaModule,
    UsersModule,
    WalletsModule,
    WebhookModule,
  ],
})
export class AppModule {}
