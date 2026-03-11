import { Global, Module } from '@nestjs/common'

import { EnvModule } from '@/modules/env/env.module'
import { MailerService } from '@/modules/mailer/mailer.service'

@Global()
@Module({
  imports: [EnvModule],
  providers: [MailerService],
  exports: [MailerService],
})
export class MailerModule {}
