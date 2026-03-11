import { randomUUID } from 'node:crypto'

import {
  Injectable,
  type OnModuleDestroy,
  type OnModuleInit,
} from '@nestjs/common'
import amqp, {
  type Channel,
  type ChannelModel,
  type ConfirmChannel,
  type ConsumeMessage,
} from 'amqplib'

import { EnvService } from '@/modules/env/env.service'
import { LoggerService } from '@/modules/logger/logger.service'

export type MessageBrokerEventMessage = {
  event: string
  payload: Record<string, unknown>
  occurredAt: string
  messageId: string
  retries: number
}

type ConsumerHandler = (message: MessageBrokerEventMessage) => Promise<void>

@Injectable()
export class MessageBrokerService implements OnModuleInit, OnModuleDestroy {
  private connection: ChannelModel | null = null
  private publishChannel: ConfirmChannel | null = null
  private consumeChannel: Channel | null = null

  constructor(
    private readonly envService: EnvService,
    private readonly logger: LoggerService,
  ) {}

  async onModuleInit() {
    if (this.envService.get('MESSAGE_BROKER_PROVIDER') !== 'rabbitmq') {
      this.logger.warn('MessageBrokerService.unsupportedProvider', {
        provider: this.envService.get('MESSAGE_BROKER_PROVIDER'),
      })
      return
    }

    await this.connect()
  }

  async onModuleDestroy() {
    if (this.consumeChannel) {
      await this.consumeChannel.close()
      this.consumeChannel = null
    }

    if (this.publishChannel) {
      await this.publishChannel.close()
      this.publishChannel = null
    }

    if (this.connection) {
      await this.connection.close()
      this.connection = null
    }
  }

  async publish(event: string, payload: Record<string, unknown>) {
    if (!this.isRabbitmqProvider()) {
      this.logger.warn(
        'MessageBrokerService.publishSkippedUnsupportedProvider',
        {
          provider: this.envService.get('MESSAGE_BROKER_PROVIDER'),
          event,
        },
      )
      return
    }

    const queue = this.envService.get('RABBITMQ_EVENTS_QUEUE')
    const message: MessageBrokerEventMessage = {
      event,
      payload,
      occurredAt: new Date().toISOString(),
      messageId: randomUUID(),
      retries: 0,
    }

    await this.publishMessage(queue, message)
  }

  async consumeEvents(handler: ConsumerHandler) {
    if (!this.isRabbitmqProvider()) {
      this.logger.warn(
        'MessageBrokerService.consumeSkippedUnsupportedProvider',
        {
          provider: this.envService.get('MESSAGE_BROKER_PROVIDER'),
        },
      )
      return
    }

    const queue = this.envService.get('RABBITMQ_EVENTS_QUEUE')
    const channel = await this.getConsumeChannel()

    if (!channel) {
      this.logger.warn('MessageBrokerService.consumeSkippedNoChannel', {
        queue,
      })
      return
    }

    const prefetch = this.envService.get('RABBITMQ_CONSUMER_PREFETCH')
    const maxRetries = this.envService.get('RABBITMQ_CONSUMER_MAX_RETRIES')

    await channel.prefetch(prefetch)

    await channel.consume(
      queue,
      (rawMessage) => {
        if (!rawMessage) {
          return
        }

        void (async () => {
          const parsedMessage = this.tryParseMessage(rawMessage)

          if (!parsedMessage) {
            await this.sendToDlq(rawMessage, 'invalid_message')
            channel.ack(rawMessage)
            return
          }

          try {
            await handler(parsedMessage)
            channel.ack(rawMessage)
          } catch (error) {
            const currentRetries = parsedMessage.retries

            if (currentRetries < maxRetries) {
              await this.requeueWithRetry(parsedMessage, currentRetries + 1)
              channel.ack(rawMessage)

              this.logger.warn('MessageBrokerService.requeued', {
                event: parsedMessage.event,
                messageId: parsedMessage.messageId,
                retries: currentRetries + 1,
              })
              return
            }

            await this.sendToDlq(rawMessage, 'max_retries_exceeded')
            channel.ack(rawMessage)

            this.logger.error(error, {
              context: 'MessageBrokerService.consumeEvents',
              event: parsedMessage.event,
              messageId: parsedMessage.messageId,
              retries: currentRetries,
            })
          }
        })()
      },
      { noAck: false },
    )

    this.logger.log('MessageBrokerService.consumerStarted', {
      queue,
      prefetch,
      maxRetries,
    })
  }

  private async connect() {
    const host = this.envService.get('RABBITMQ_HOST')
    const port = this.envService.get('RABBITMQ_PORT')
    const user = this.envService.get('RABBITMQ_USER')
    const pass = this.envService.get('RABBITMQ_PASS')
    const url = `amqp://${encodeURIComponent(user)}:${encodeURIComponent(pass)}@${host}:${port}`

    try {
      const connection = await amqp.connect(url)

      connection.on('error', (error) => {
        this.logger.warn('MessageBrokerService.connectionError', String(error))
      })

      connection.on('close', () => {
        this.logger.warn('MessageBrokerService.connectionClosed')
        this.connection = null
        this.publishChannel = null
        this.consumeChannel = null
      })

      this.connection = connection
      this.logger.log('MessageBrokerService.connected', { host, port })

      const publishChannel = await connection.createConfirmChannel()
      const consumeChannel = await connection.createChannel()

      await this.prepareTopology(publishChannel)
      await this.prepareTopology(consumeChannel)

      this.publishChannel = publishChannel
      this.consumeChannel = consumeChannel
    } catch (error) {
      this.connection = null
      this.publishChannel = null
      this.consumeChannel = null
      this.logger.warn('MessageBrokerService.connectFailed', String(error))
    }
  }

  private async prepareTopology(channel: Channel | ConfirmChannel) {
    const queue = this.envService.get('RABBITMQ_EVENTS_QUEUE')
    const dlx = this.envService.get('RABBITMQ_DLX_NAME')
    const dlq = this.envService.get('RABBITMQ_DLQ_NAME')

    await channel.assertExchange(dlx, 'direct', { durable: true })
    await channel.assertQueue(dlq, { durable: true })
    await channel.bindQueue(dlq, dlx, dlq)

    await channel.assertQueue(queue, {
      durable: true,
      arguments: {
        'x-dead-letter-exchange': dlx,
        'x-dead-letter-routing-key': dlq,
      },
    })
  }

  private async publishMessage(
    queue: string,
    message: MessageBrokerEventMessage,
  ) {
    const channel = await this.getPublishChannel()

    if (!channel) {
      this.logger.warn('MessageBrokerService.publishSkippedNoChannel', {
        queue,
        event: message.event,
      })
      return
    }

    await new Promise<void>((resolve, reject) => {
      channel.sendToQueue(
        queue,
        Buffer.from(JSON.stringify(message)),
        {
          persistent: true,
          contentType: 'application/json',
          messageId: message.messageId,
          timestamp: Date.now(),
          headers: {
            'x-retries': message.retries,
            'x-event': message.event,
          },
        },
        (error) => {
          if (error) {
            reject(error instanceof Error ? error : new Error(String(error)))
            return
          }

          resolve()
        },
      )
    })
  }

  private tryParseMessage(rawMessage: ConsumeMessage) {
    try {
      const parsed = JSON.parse(
        rawMessage.content.toString(),
      ) as Partial<MessageBrokerEventMessage>

      if (!parsed.event || !parsed.payload || !parsed.messageId) {
        return null
      }

      return {
        event: parsed.event,
        payload: parsed.payload,
        occurredAt: parsed.occurredAt ?? new Date().toISOString(),
        messageId: parsed.messageId,
        retries: typeof parsed.retries === 'number' ? parsed.retries : 0,
      }
    } catch {
      return null
    }
  }

  private async requeueWithRetry(
    message: MessageBrokerEventMessage,
    retries: number,
  ) {
    const delayMs = this.envService.get('RABBITMQ_CONSUMER_RETRY_DELAY_MS')

    if (delayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, delayMs))
    }

    await this.publishMessage(this.envService.get('RABBITMQ_EVENTS_QUEUE'), {
      ...message,
      retries,
      occurredAt: new Date().toISOString(),
    })
  }

  private async sendToDlq(rawMessage: ConsumeMessage, reason: string) {
    const dlx = this.envService.get('RABBITMQ_DLX_NAME')
    const dlq = this.envService.get('RABBITMQ_DLQ_NAME')
    const publishChannel = await this.getPublishChannel()

    if (!publishChannel) {
      this.logger.warn('MessageBrokerService.dlqSkippedNoChannel', {
        reason,
      })
      return
    }

    const headers = {
      ...(rawMessage.properties.headers ?? {}),
      'x-death-reason': reason,
      'x-death-at': new Date().toISOString(),
    }

    await new Promise<void>((resolve, reject) => {
      publishChannel.publish(
        dlx,
        dlq,
        rawMessage.content,
        {
          persistent: true,
          contentType: rawMessage.properties.contentType || 'application/json',
          messageId: rawMessage.properties.messageId,
          headers,
        },
        (error) => {
          if (error) {
            reject(error instanceof Error ? error : new Error(String(error)))
            return
          }

          resolve()
        },
      )
    })
  }

  private async getPublishChannel() {
    if (this.publishChannel) {
      return this.publishChannel
    }

    await this.connect()
    return this.publishChannel
  }

  private async getConsumeChannel() {
    if (this.consumeChannel) {
      return this.consumeChannel
    }

    await this.connect()
    return this.consumeChannel
  }

  private isRabbitmqProvider() {
    return this.envService.get('MESSAGE_BROKER_PROVIDER') === 'rabbitmq'
  }
}
