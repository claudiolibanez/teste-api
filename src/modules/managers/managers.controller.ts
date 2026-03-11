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
import { CreateManagerDto } from '@/modules/managers/dtos/create-manager.dto'
import { ListManagersQueryDto } from '@/modules/managers/dtos/list-managers-query.dto'
import { ManagerIdParamsDto } from '@/modules/managers/dtos/manager-id-params.dto'
import { ManagerResponseDto } from '@/modules/managers/dtos/manager-response.dto'
import { UpdateManagerDto } from '@/modules/managers/dtos/update-manager.dto'
import { ManagersService } from '@/modules/managers/managers.service'
import {
  createManagerSchema,
  listManagersQuerySchema,
  updateManagerSchema,
} from '@/modules/managers/schemas/managers.schema'

@ApiTags('Managers')
@Scopes('platform', 'tenant')
@Roles('ADMIN')
@Controller('managers')
export class ManagersController {
  constructor(private readonly managersService: ManagersService) {}

  @Get()
  @Permissions('managers:read')
  @ApiOperation({ summary: 'Lista usuários gerentes conforme escopo do admin' })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 20 })
  @ApiQuery({ name: 'tenantId', required: false, format: 'uuid' })
  @ApiQuery({ name: 'name', required: false, example: 'Manager' })
  @ApiQuery({ name: 'email', required: false, example: 'manager@tenant.com' })
  @ApiQuery({ name: 'status', required: false, example: 'ACTIVE' })
  @ApiQuery({ name: 'isVerified', required: false, example: true })
  @ApiOkResponse({ type: ManagerResponseDto, isArray: true })
  async findAll(
    @CurrentUser() user: UserPayload,
    @Query() query: ListManagersQueryDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    const parsed = listManagersQuerySchema.parse(query)
    const result = await this.managersService.findAll(parsed, user)
    response.setHeader('x-total-count', String(result.total))
    return result.managers
  }

  @Post()
  @Permissions('managers:create')
  @ApiOperation({ summary: 'Cria usuário gerente' })
  @ApiCreatedResponse({ type: ManagerResponseDto })
  create(@Body() body: CreateManagerDto, @CurrentUser() user: UserPayload) {
    return this.managersService.create(createManagerSchema.parse(body), user)
  }

  @Patch(':id')
  @Permissions('managers:update')
  @ApiOperation({ summary: 'Atualiza usuário gerente' })
  @ApiOkResponse({ type: ManagerResponseDto })
  update(
    @Param() params: ManagerIdParamsDto,
    @Body() body: UpdateManagerDto,
    @CurrentUser() user: UserPayload,
  ) {
    return this.managersService.update(
      params.id,
      updateManagerSchema.parse(body),
      user,
    )
  }

  @Patch(':id/block')
  @Permissions('managers:block')
  @ApiOperation({ summary: 'Bloqueia usuário gerente' })
  @ApiOkResponse({ type: ManagerResponseDto })
  block(@Param() params: ManagerIdParamsDto, @CurrentUser() user: UserPayload) {
    return this.managersService.block(params.id, user)
  }

  @Patch(':id/unblock')
  @Permissions('managers:unblock')
  @ApiOperation({ summary: 'Desbloqueia usuário gerente' })
  @ApiOkResponse({ type: ManagerResponseDto })
  unblock(
    @Param() params: ManagerIdParamsDto,
    @CurrentUser() user: UserPayload,
  ) {
    return this.managersService.unblock(params.id, user)
  }
}
