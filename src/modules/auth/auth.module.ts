import { Module } from '@nestjs/common'
import { APP_GUARD } from '@nestjs/core'

import { AccountsModule } from '@/modules/accounts/accounts.module'
import { AuthController } from '@/modules/auth/auth.controller'
import { AuthService } from '@/modules/auth/auth.service'
import { JwtAuthGuard } from '@/modules/auth/guards/jwt-auth.guard'
import { PermissionsGuard } from '@/modules/auth/guards/permissions.guard'
import { RolesGuard } from '@/modules/auth/guards/roles.guard'
import { ScopesGuard } from '@/modules/auth/guards/scopes.guard'
import { JwtStrategy } from '@/modules/auth/strategies/jwt.strategy'
import { EncryptModule } from '@/modules/encrypt/encrypt.module'
import { EnvModule } from '@/modules/env/env.module'
import { HasherModule } from '@/modules/hasher/hasher.module'
import { MailerModule } from '@/modules/mailer/mailer.module'
import { PrismaModule } from '@/modules/prisma/prisma.module'
import { TenancyModule } from '@/modules/tenancy/tenancy.module'
import { TokensModule } from '@/modules/tokens/tokens.module'
import { UsersModule } from '@/modules/users/users.module'

@Module({
  imports: [
    EnvModule,
    EncryptModule,
    TenancyModule,
    PrismaModule,
    HasherModule,
    UsersModule,
    AccountsModule,
    TokensModule,
    MailerModule,
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    JwtStrategy,
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: ScopesGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
    {
      provide: APP_GUARD,
      useClass: PermissionsGuard,
    },
  ],
  exports: [AuthService],
})
export class AuthModule {}
