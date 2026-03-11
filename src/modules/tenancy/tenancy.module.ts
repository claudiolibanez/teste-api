import {
  type MiddlewareConsumer,
  Module,
  type NestModule,
  RequestMethod,
} from '@nestjs/common'

import { RequestContextService } from '@/common/context/request-context.service'
import { RequestContextMiddleware } from '@/common/middlewares/request-context.middleware'
import { TenantResolverMiddleware } from '@/common/middlewares/tenant-resolver.middleware'
import { EnvModule } from '@/modules/env/env.module'
import { PrismaModule } from '@/modules/prisma/prisma.module'
import { TenancyService } from '@/modules/tenancy/tenancy.service'

@Module({
  imports: [EnvModule, PrismaModule],
  providers: [RequestContextService, TenancyService],
  exports: [RequestContextService, TenancyService],
})
export class TenancyModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(RequestContextMiddleware, TenantResolverMiddleware)
      .forRoutes({ path: '*path', method: RequestMethod.ALL })
  }
}
