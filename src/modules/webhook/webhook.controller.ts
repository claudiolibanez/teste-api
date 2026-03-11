import { Body, Controller, HttpCode, Post } from '@nestjs/common'
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger'

import { RoutePublic } from '@/modules/auth/decorators/route.public'
import { BoletoWebhookDto } from '@/modules/webhook/dtos/boleto-webhook.dto'
import { PixWebhookDto } from '@/modules/webhook/dtos/pix-webhook.dto'
import { TedWebhookDto } from '@/modules/webhook/dtos/ted-webhook.dto'
import { TevWebhookDto } from '@/modules/webhook/dtos/tev-webhook.dto'
import { WebhookAckResponseDto } from '@/modules/webhook/dtos/webhook-ack-response.dto'
import type {
  BoletoWebhookInput,
  PixWebhookInput,
  TedWebhookInput,
  TevWebhookInput,
} from '@/modules/webhook/schemas/webhook.schema'
import { WebhookService } from '@/modules/webhook/webhook.service'

@ApiTags('Webhook')
@RoutePublic()
@Controller('webhook')
export class WebhookController {
  constructor(private readonly webhookService: WebhookService) {}

  @Post('pix')
  @HttpCode(200)
  @ApiOperation({ summary: 'Processa resposta de webhook PIX' })
  @ApiOkResponse({ type: WebhookAckResponseDto })
  pix(@Body() body: PixWebhookDto) {
    return this.webhookService.handlePix(body as PixWebhookInput)
  }

  @Post('boleto')
  @HttpCode(200)
  @ApiOperation({ summary: 'Processa resposta de webhook boleto' })
  @ApiOkResponse({ type: WebhookAckResponseDto })
  boleto(@Body() body: BoletoWebhookDto) {
    return this.webhookService.handleBoleto(body as BoletoWebhookInput)
  }

  @Post('transfer/ted')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Processa resposta de webhook de transferência TED',
  })
  @ApiOkResponse({ type: WebhookAckResponseDto })
  ted(@Body() body: TedWebhookDto) {
    return this.webhookService.handleTed(body as TedWebhookInput)
  }

  @Post('transfer/tev')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Processa resposta de webhook de transferência TEV',
  })
  @ApiOkResponse({ type: WebhookAckResponseDto })
  tev(@Body() body: TevWebhookDto) {
    return this.webhookService.handleTev(body as TevWebhookInput)
  }
}
