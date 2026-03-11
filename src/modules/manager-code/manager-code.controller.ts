import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Res,
} from '@nestjs/common'
import {
  ApiBadRequestResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger'
import type { Response } from 'express'

import { CurrentUser } from '@/modules/auth/decorators/current-user.decorator'
import { Permissions } from '@/modules/auth/decorators/permissions.decorator'
import { Roles } from '@/modules/auth/decorators/roles.decorator'
import { Scopes } from '@/modules/auth/decorators/scopes.decorator'
import type { UserPayload } from '@/modules/auth/strategies/jwt.strategy'
import { CreateManagerCodeDto } from '@/modules/manager-code/dtos/create-manager-code.dto'
import { GetManagerCodeParamsDto } from '@/modules/manager-code/dtos/get-manager-code-params.dto'
import { ListManagerCodesQueryDto } from '@/modules/manager-code/dtos/list-manager-codes-query.dto'
import { ManagerCodeService } from '@/modules/manager-code/manager-code.service'
import {
  createManagerCodeSchema,
  listManagerCodesQuerySchema,
  managerCodeByIdParamsSchema,
} from '@/modules/manager-code/schemas/manager-code.schema'

@ApiTags('Manager Codes')
@ApiUnauthorizedResponse({
  description: 'Token ausente, inválido ou expirado.',
})
@ApiForbiddenResponse({
  description: 'Acesso permitido apenas para manager de tenant.',
})
@Scopes('tenant')
@Roles('MANAGER')
@Controller('manager-codes')
export class ManagerCodeController {
  constructor(private readonly managerCodeService: ManagerCodeService) {}

  @Post()
  @ApiOperation({
    summary: 'Gera código alfanumérico de manager para onboarding',
  })
  @ApiCreatedResponse({ description: 'Código gerado com sucesso.' })
  @ApiBadRequestResponse({ description: 'Payload inválido.' })
  @Permissions('manager-codes:create')
  create(@Body() body: CreateManagerCodeDto, @CurrentUser() user: UserPayload) {
    return this.managerCodeService.create(
      createManagerCodeSchema.parse(body),
      user,
    )
  }

  @Get()
  @ApiOperation({ summary: 'Lista códigos gerados pelo manager' })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 20 })
  @ApiOkResponse({
    description: 'Lista de códigos de manager.',
    headers: {
      'x-total-count': {
        description: 'Total de códigos encontrados.',
        schema: { type: 'integer', example: 10 },
      },
    },
  })
  @Permissions('manager-codes:read')
  async list(
    @Query() query: ListManagerCodesQueryDto,
    @CurrentUser() user: UserPayload,
    @Res({ passthrough: true }) res: Response,
  ) {
    const parsed = listManagerCodesQuerySchema.parse(query)
    const { codes, total } = await this.managerCodeService.list(parsed, user)
    res.setHeader('x-total-count', String(total))
    return codes
  }

  @Patch(':id/revoke')
  @ApiOperation({ summary: 'Revoga um código gerado pelo manager' })
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiOkResponse({ description: 'Código revogado com sucesso.' })
  @Permissions('manager-codes:revoke')
  revoke(
    @Param() params: GetManagerCodeParamsDto,
    @CurrentUser() user: UserPayload,
  ) {
    const { id } = managerCodeByIdParamsSchema.parse(params)
    return this.managerCodeService.revoke(id, user)
  }
}
