import { randomUUID } from 'node:crypto'

import {
  SendEmailCommand,
  type SendEmailCommandInput,
  SESv2Client,
} from '@aws-sdk/client-sesv2'
import { Injectable } from '@nestjs/common'

import { EnvService } from '@/modules/env/env.service'
import { LoggerService } from '@/modules/logger/logger.service'

export interface MailAddress {
  email: string
  name?: string
}

export interface SendMailInput {
  to: Array<string | MailAddress> | string | MailAddress
  subject: string
  html?: string
  text?: string
  cc?: Array<string | MailAddress>
  bcc?: Array<string | MailAddress>
  replyTo?: Array<string | MailAddress>
  tags?: Record<string, string>
}

@Injectable()
export class MailerService {
  private readonly provider: 'console-logger' | 'aws-ses'
  private readonly fromEmail: string
  private readonly sesClient: SESv2Client | null

  constructor(
    private readonly env: EnvService,
    private readonly logger: LoggerService,
  ) {
    this.provider = this.env.get('MAILER_PROVIDER')
    this.fromEmail = this.env.get('MAILER_FROM_EMAIL')

    if (this.provider === 'console-logger') {
      this.sesClient = null
      return
    }

    const region = this.env.get('MAILER_SES_REGION')
    const endpoint = this.env.get('MAILER_SES_ENDPOINT')

    this.sesClient = new SESv2Client({
      region,
      ...(endpoint ? { endpoint } : {}),
    })
  }

  async send(input: SendMailInput) {
    if (!input.html && !input.text) {
      throw new Error('MAILER_BODY_REQUIRED')
    }

    const to = this.normalizeAddresses(input.to)
    const cc = this.normalizeAddresses(input.cc)
    const bcc = this.normalizeAddresses(input.bcc)
    const replyTo = this.normalizeAddresses(input.replyTo)

    if (this.provider === 'console-logger') {
      const messageId = `dev-${randomUUID()}`

      this.logger.log('MailerService.consoleLoggerPreview', {
        messageId,
        provider: 'console-logger',
        from: this.fromEmail,
        to,
        cc,
        bcc,
        replyTo,
        subject: input.subject,
        text: input.text,
        html: input.html,
        tags: input.tags,
      })

      return {
        messageId,
        provider: 'console-logger' as const,
      }
    }

    if (!this.sesClient) {
      throw new Error('MAILER_SES_NOT_CONFIGURED')
    }

    const commandInput: SendEmailCommandInput = {
      FromEmailAddress: this.fromEmail,
      Destination: {
        ToAddresses: to,
        ...(cc.length > 0 ? { CcAddresses: cc } : {}),
        ...(bcc.length > 0 ? { BccAddresses: bcc } : {}),
      },
      ...(replyTo.length > 0 ? { ReplyToAddresses: replyTo } : {}),
      ...(this.env.get('MAILER_SES_CONFIGURATION_SET')
        ? {
            ConfigurationSetName: this.env.get('MAILER_SES_CONFIGURATION_SET'),
          }
        : {}),
      ...(input.tags
        ? {
            EmailTags: Object.entries(input.tags).map(([name, value]) => ({
              Name: name,
              Value: value,
            })),
          }
        : {}),
      Content: {
        Simple: {
          Subject: {
            Data: input.subject,
            Charset: 'UTF-8',
          },
          Body: {
            ...(input.text
              ? {
                  Text: {
                    Data: input.text,
                    Charset: 'UTF-8',
                  },
                }
              : {}),
            ...(input.html
              ? {
                  Html: {
                    Data: input.html,
                    Charset: 'UTF-8',
                  },
                }
              : {}),
          },
        },
      },
    }

    const response = await this.sesClient.send(
      new SendEmailCommand(commandInput),
    )

    this.logger.log('MailerService.sent', {
      provider: this.provider,
      messageId: response.MessageId,
      to,
      subject: input.subject,
    })

    return {
      messageId: response.MessageId ?? null,
      provider: 'aws-ses' as const,
    }
  }

  private normalizeAddresses(
    input?: Array<string | MailAddress> | string | MailAddress,
  ) {
    if (!input) {
      return []
    }

    const list = Array.isArray(input) ? input : [input]

    return list.map((item) => {
      if (typeof item === 'string') {
        return item
      }

      return item.name ? `${item.name} <${item.email}>` : item.email
    })
  }
}
