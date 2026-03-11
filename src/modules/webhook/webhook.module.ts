import { Module } from '@nestjs/common'

import { PrismaModule } from '@/modules/prisma/prisma.module'
import { WebhookController } from '@/modules/webhook/webhook.controller'
import { WebhookService } from '@/modules/webhook/webhook.service'

@Module({
  imports: [PrismaModule],
  controllers: [WebhookController],
  providers: [WebhookService],
  exports: [WebhookService],
})
export class WebhookModule {}
