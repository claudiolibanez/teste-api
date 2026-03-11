import { Global, Module } from '@nestjs/common'

import { EnvModule } from '@/modules/env/env.module'
import { MessageBrokerConsumerService } from '@/modules/message-broker/message-broker.consumer.service'
import { MessageBrokerService } from '@/modules/message-broker/message-broker.service'

@Global()
@Module({
  imports: [EnvModule],
  providers: [MessageBrokerService, MessageBrokerConsumerService],
  exports: [MessageBrokerService],
})
export class MessageBrokerModule {}
