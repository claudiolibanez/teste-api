import { Body, Controller, Get, Param, Post } from '@nestjs/common'
import {
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger'

import { Permissions } from '@/modules/auth/decorators/permissions.decorator'
import { Roles } from '@/modules/auth/decorators/roles.decorator'
import { Scopes } from '@/modules/auth/decorators/scopes.decorator'
import { ChargesService } from '@/modules/charges/charges.service'
import { CreatePixChargeDto } from '@/modules/charges/dtos/create-pix-charge.dto'
import { PixChargeIdParamsDto } from '@/modules/charges/dtos/pix-charge-id-params.dto'
import { PixChargeResponseDto } from '@/modules/charges/dtos/pix-charge-response.dto'
import { createPixChargeSchema } from '@/modules/charges/schemas/charges.schema'

@ApiTags('Charges')
@Scopes('platform', 'tenant')
@Roles('ADMIN', 'MANAGER')
@Controller('charges')
export class ChargesController {
  constructor(private readonly chargesService: ChargesService) {}

  @Post('pix')
  @Permissions('charges:create')
  @ApiOperation({ summary: 'Cria cobrança Pix para a conta informada' })
  @ApiCreatedResponse({ type: PixChargeResponseDto })
  createPix(@Body() body: CreatePixChargeDto) {
    return this.chargesService.createPix(createPixChargeSchema.parse(body))
  }

  @Get('pix/:id')
  @Permissions('charges:read')
  @ApiOperation({ summary: 'Busca cobrança Pix por id' })
  @ApiOkResponse({ type: PixChargeResponseDto })
  findPixById(@Param() params: PixChargeIdParamsDto) {
    return this.chargesService.findPixById(params.id)
  }
}
