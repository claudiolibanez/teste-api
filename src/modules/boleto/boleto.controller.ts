import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
  Res,
} from '@nestjs/common'
import {
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger'
import type { Response } from 'express'

import { CurrentUser } from '@/modules/auth/decorators/current-user.decorator'
import { Permissions } from '@/modules/auth/decorators/permissions.decorator'
import { Roles } from '@/modules/auth/decorators/roles.decorator'
import { Scopes } from '@/modules/auth/decorators/scopes.decorator'
import type { UserPayload } from '@/modules/auth/strategies/jwt.strategy'
import { BoletoService } from '@/modules/boleto/boleto.service'
import { BoletoIdParamsDto } from '@/modules/boleto/dtos/boleto-id-params.dto'
import { BoletoResponseDto } from '@/modules/boleto/dtos/boleto-response.dto'
import { CreateBoletoDto } from '@/modules/boleto/dtos/create-boleto.dto'
import { ListBoletosQueryDto } from '@/modules/boleto/dtos/list-boletos-query.dto'
import {
  createBoletoSchema,
  listBoletosQuerySchema,
} from '@/modules/boleto/schemas/boleto.schema'

@ApiTags('Boleto')
@Scopes('tenant')
@Roles('ADMIN', 'MANAGER', 'CLIENT')
@Controller('boletos')
export class BoletoController {
  constructor(private readonly boletoService: BoletoService) {}

  @Post()
  @Permissions('boletos:create')
  @ApiOperation({ summary: 'Cria um boleto para pagamento' })
  @ApiCreatedResponse({ type: BoletoResponseDto })
  create(@Body() body: CreateBoletoDto, @CurrentUser() user: UserPayload) {
    return this.boletoService.create(createBoletoSchema.parse(body), user)
  }

  @Get()
  @Permissions('boletos:read')
  @ApiOperation({ summary: 'Lista boletos criados e pagos do usuário' })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 20 })
  @ApiQuery({ name: 'status', required: false, example: 'PAID' })
  @ApiOkResponse({ type: BoletoResponseDto, isArray: true })
  async findAll(
    @Query() query: ListBoletosQueryDto,
    @CurrentUser() user: UserPayload,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.boletoService.findAll(
      listBoletosQuerySchema.parse(query),
      user,
    )
    response.setHeader('x-total-count', String(result.total))
    return result.boletos
  }

  @Post(':id/pay')
  @HttpCode(200)
  @Permissions('boletos:pay')
  @ApiOperation({ summary: 'Paga um boleto' })
  @ApiOkResponse({ type: BoletoResponseDto })
  pay(@Param() params: BoletoIdParamsDto, @CurrentUser() user: UserPayload) {
    return this.boletoService.pay(params.id, user)
  }
}
