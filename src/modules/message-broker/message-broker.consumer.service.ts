import { Injectable, type OnModuleInit } from '@nestjs/common'

import { EnvService } from '@/modules/env/env.service'
import { LoggerService } from '@/modules/logger/logger.service'
import {
  type MessageBrokerEventMessage,
  MessageBrokerService,
} from '@/modules/message-broker/message-broker.service'

@Injectable()
export class MessageBrokerConsumerService implements OnModuleInit {
  constructor(
    private readonly envService: EnvService,
    private readonly messageBrokerService: MessageBrokerService,
    private readonly logger: LoggerService,
  ) {}

  async onModuleInit() {
    if (!this.envService.get('RABBITMQ_CONSUMER_ENABLED')) {
      this.logger.log('MessageBrokerConsumerService.disabled')
      return
    }

    await this.messageBrokerService.consumeEvents(async (message) => {
      await this.handleMessage(message)
    })
  }

  private async handleMessage(message: MessageBrokerEventMessage) {
    switch (message.event) {
      case 'users.created':
      case 'users.updated':
      case 'users.deleted':
      case 'accounts.created':
      case 'accounts.updated':
      case 'accounts.deleted':
      case 'accounts.approval.tenant-approved':
      case 'accounts.approval.platform-approved':
      case 'accounts.approval.rejected':
      case 'sessions.revoked':
      case 'sessions.revokedAll':
      case 'fees.plan.created':
      case 'fees.plan.updated':
      case 'fees.policy.approval_requested':
      case 'fees.policy.approved':
      case 'fees.policy.rejected':
      case 'fees.default-plan.updated':
      case 'comissions.plan.created':
      case 'comissions.plan.updated':
      case 'comissions.policy.approval_requested':
      case 'comissions.policy.approved':
      case 'comissions.policy.rejected':
      case 'comissions.default-plan.updated':
      case 'manager-codes.created':
      case 'manager-codes.revoked':
      case 'manager-codes.redeemed':
      case 'onboarding.client.created': {
        this.logger.log('MessageBrokerConsumerService.eventProcessed', {
          event: message.event,
          messageId: message.messageId,
          retries: message.retries,
          payload: message.payload,
        })
        return
      }
      default: {
        this.logger.warn('MessageBrokerConsumerService.unknownEvent', {
          event: message.event,
          messageId: message.messageId,
        })
      }
    }
  }
}
