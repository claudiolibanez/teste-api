import { Global, Module } from '@nestjs/common'

import { PrismaModule } from '@/modules/prisma/prisma.module'
import { TokensService } from '@/modules/tokens/tokens.service'

@Global()
@Module({
  imports: [PrismaModule],
  providers: [TokensService],
  exports: [TokensService],
})
export class TokensModule {}
