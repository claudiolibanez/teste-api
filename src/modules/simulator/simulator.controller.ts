import { Controller, Get, Query } from '@nestjs/common'
import { ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger'

import { CurrentUser } from '@/modules/auth/decorators/current-user.decorator'
import { Permissions } from '@/modules/auth/decorators/permissions.decorator'
import { Roles } from '@/modules/auth/decorators/roles.decorator'
import { Scopes } from '@/modules/auth/decorators/scopes.decorator'
import type { UserPayload } from '@/modules/auth/strategies/jwt.strategy'
import { SimulatorCommissionsResponseDto } from '@/modules/simulator/dtos/simulator-commissions-response.dto'
import { SimulatorFeesResponseDto } from '@/modules/simulator/dtos/simulator-fees-response.dto'
import { SimulatorInputDto } from '@/modules/simulator/dtos/simulator-input.dto'
import { SimulatorQuoteResponseDto } from '@/modules/simulator/dtos/simulator-quote-response.dto'
import { simulatorInputSchema } from '@/modules/simulator/schemas/simulator.schema'
import { SimulatorService } from '@/modules/simulator/simulator.service'

@ApiTags('Simulator')
@Scopes('tenant')
@Roles('ADMIN', 'MANAGER', 'CLIENT')
@Controller('simulator')
export class SimulatorController {
  constructor(private readonly simulatorService: SimulatorService) {}

  @Get('fees')
  @Permissions('simulator:read')
  @ApiOperation({ summary: 'Simula taxas por método de pagamento' })
  @ApiQuery({ name: 'method', required: true, example: 'PIX' })
  @ApiQuery({ name: 'amount', required: true, example: 100 })
  @ApiQuery({ name: 'currency', required: false, example: 'BRL' })
  @ApiOkResponse({ type: SimulatorFeesResponseDto })
  fees(@Query() query: SimulatorInputDto, @CurrentUser() user: UserPayload) {
    return this.simulatorService.fees(simulatorInputSchema.parse(query), user)
  }

  @Get('commissions')
  @Permissions('simulator:read')
  @ApiOperation({ summary: 'Simula comissões por método de pagamento' })
  @ApiQuery({ name: 'method', required: true, example: 'BOLETO' })
  @ApiQuery({ name: 'amount', required: true, example: 100 })
  @ApiQuery({ name: 'currency', required: false, example: 'BRL' })
  @ApiOkResponse({ type: SimulatorCommissionsResponseDto })
  commissions(
    @Query() query: SimulatorInputDto,
    @CurrentUser() user: UserPayload,
  ) {
    return this.simulatorService.commissions(
      simulatorInputSchema.parse(query),
      user,
    )
  }

  @Get('quote')
  @Permissions('simulator:read')
  @ApiOperation({
    summary: 'Simula cotação final com taxas e comissões por método',
  })
  @ApiQuery({ name: 'method', required: true, example: 'TED' })
  @ApiQuery({ name: 'amount', required: true, example: 100 })
  @ApiQuery({ name: 'currency', required: false, example: 'BRL' })
  @ApiOkResponse({ type: SimulatorQuoteResponseDto })
  quote(@Query() query: SimulatorInputDto, @CurrentUser() user: UserPayload) {
    return this.simulatorService.quote(simulatorInputSchema.parse(query), user)
  }
}
