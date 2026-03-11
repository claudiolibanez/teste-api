import { Controller, Get, Query, Res } from '@nestjs/common'
import { ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger'
import type { Response } from 'express'

import { CurrentUser } from '@/modules/auth/decorators/current-user.decorator'
import { Permissions } from '@/modules/auth/decorators/permissions.decorator'
import { Roles } from '@/modules/auth/decorators/roles.decorator'
import { Scopes } from '@/modules/auth/decorators/scopes.decorator'
import type { UserPayload } from '@/modules/auth/strategies/jwt.strategy'
import { ListMovementsQueryDto } from '@/modules/movements/dtos/list-movements-query.dto'
import { MovementResponseDto } from '@/modules/movements/dtos/movement-response.dto'
import { MovementsService } from '@/modules/movements/movements.service'
import { listMovementsQuerySchema } from '@/modules/movements/schemas/movements.schema'

@ApiTags('Movements')
@Scopes('tenant')
@Roles('ADMIN', 'MANAGER', 'CLIENT')
@Controller('movements')
export class MovementsController {
  constructor(private readonly movementsService: MovementsService) {}

  @Get()
  @Permissions('movements:read')
  @ApiOperation({
    summary: 'Lista movimentações da conta do usuário autenticado (extrato)',
  })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 20 })
  @ApiQuery({ name: 'status', required: false, example: 'SETTLED' })
  @ApiQuery({ name: 'method', required: false, example: 'PIX' })
  @ApiQuery({ name: 'type', required: false, example: 'IN' })
  @ApiQuery({
    name: 'from',
    required: false,
    example: '2026-03-01T00:00:00.000Z',
  })
  @ApiQuery({
    name: 'to',
    required: false,
    example: '2026-03-31T23:59:59.999Z',
  })
  @ApiOkResponse({ type: MovementResponseDto, isArray: true })
  async list(
    @CurrentUser() user: UserPayload,
    @Query() query: ListMovementsQueryDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    const parsedQuery = listMovementsQuerySchema.parse(query)
    const result = await this.movementsService.list(user, parsedQuery)
    response.setHeader('x-total-count', String(result.total))
    return result.movements
  }
}
