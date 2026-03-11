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
  ApiNotFoundResponse,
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
import { CreateFeePlanDto } from '@/modules/fees/dtos/create-fee-plan.dto'
import { CreateFeePolicyDto } from '@/modules/fees/dtos/create-fee-policy.dto'
import { GetFeesByIdParamsDto } from '@/modules/fees/dtos/get-fees-by-id-params.dto'
import { ListFeePoliciesQueryDto } from '@/modules/fees/dtos/list-fee-policies-query.dto'
import { ResolveEffectiveFeePolicyQueryDto } from '@/modules/fees/dtos/resolve-effective-fee-policy-query.dto'
import { SetDefaultFeePlanDto } from '@/modules/fees/dtos/set-default-fee-plan.dto'
import { UpdateFeePlanDto } from '@/modules/fees/dtos/update-fee-plan.dto'
import { UpdateFeePolicyDto } from '@/modules/fees/dtos/update-fee-policy.dto'
import { FeesService } from '@/modules/fees/fees.service'
import {
  byIdParamsSchema,
  createFeePlanSchema,
  createFeePolicySchema,
  listFeePoliciesQuerySchema,
  rejectFeePolicySchema,
  resolveEffectiveFeePolicyQuerySchema,
  setDefaultFeePlanSchema,
  updateFeePlanSchema,
  updateFeePolicySchema,
} from '@/modules/fees/schemas/fees.schema'

@ApiTags('Fees')
@ApiUnauthorizedResponse({
  description: 'Token ausente, inválido ou expirado.',
})
@ApiForbiddenResponse({
  description: 'Acesso restrito por escopo, role e permissões.',
})
@Scopes('platform', 'tenant')
@Roles('ADMIN', 'MANAGER')
@Controller('fees')
export class FeesController {
  constructor(private readonly feesService: FeesService) {}

  @Post('plans')
  @ApiOperation({ summary: 'Cria plano de taxas (apenas platform admin)' })
  @ApiCreatedResponse({ description: 'Plano de taxas criado com sucesso.' })
  @ApiBadRequestResponse({ description: 'Payload inválido.' })
  @Permissions('fees:global-manage')
  createPlan(@Body() body: CreateFeePlanDto, @CurrentUser() user: UserPayload) {
    return this.feesService.createPlan(createFeePlanSchema.parse(body), user)
  }

  @Get('plans')
  @ApiOperation({ summary: 'Lista planos de taxas' })
  @ApiOkResponse({ description: 'Planos encontrados.' })
  @ApiQuery({ name: 'tenantId', required: false, type: String })
  @Permissions('fees:read')
  listPlans(
    @CurrentUser() user: UserPayload,
    @Query('tenantId') tenantId?: string,
  ) {
    return this.feesService.listPlans(user, tenantId)
  }

  @Get('plans/:id')
  @ApiOperation({ summary: 'Busca plano de taxas por ID' })
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiOkResponse({ description: 'Plano encontrado.' })
  @ApiNotFoundResponse({ description: 'Plano não encontrado.' })
  @ApiQuery({ name: 'tenantId', required: false, type: String })
  @Permissions('fees:read')
  getPlan(
    @Param() params: GetFeesByIdParamsDto,
    @CurrentUser() user: UserPayload,
    @Query('tenantId') tenantId?: string,
  ) {
    const { id } = byIdParamsSchema.parse(params)
    return this.feesService.getPlanById(id, user, tenantId)
  }

  @Patch('plans/:id')
  @ApiOperation({ summary: 'Atualiza plano de taxas (apenas platform admin)' })
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiOkResponse({ description: 'Plano atualizado com sucesso.' })
  @ApiBadRequestResponse({ description: 'Payload inválido.' })
  @ApiNotFoundResponse({ description: 'Plano não encontrado.' })
  @Permissions('fees:global-manage')
  updatePlan(
    @Param() params: GetFeesByIdParamsDto,
    @Body() body: UpdateFeePlanDto,
    @CurrentUser() user: UserPayload,
  ) {
    const { id } = byIdParamsSchema.parse(params)
    return this.feesService.updatePlan(
      id,
      updateFeePlanSchema.parse(body),
      user,
    )
  }

  @Post('policies')
  @ApiOperation({
    summary: 'Cria política de taxa (tenant/manager entra em aprovação)',
  })
  @ApiCreatedResponse({ description: 'Política criada com sucesso.' })
  @ApiBadRequestResponse({ description: 'Payload inválido.' })
  @Permissions('fees:manage')
  createPolicy(
    @Body() body: CreateFeePolicyDto,
    @CurrentUser() user: UserPayload,
  ) {
    return this.feesService.createPolicy(
      createFeePolicySchema.parse(body),
      user,
    )
  }

  @Get('policies')
  @ApiOperation({ summary: 'Lista políticas de taxa' })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 20 })
  @ApiOkResponse({
    description: 'Políticas encontradas.',
    headers: {
      'x-total-count': {
        description: 'Total de políticas com filtros aplicados.',
        schema: { type: 'integer', example: 10 },
      },
    },
  })
  @Permissions('fees:read')
  async listPolicies(
    @Query() query: ListFeePoliciesQueryDto,
    @CurrentUser() user: UserPayload,
    @Res({ passthrough: true }) res: Response,
  ) {
    const parsedQuery = listFeePoliciesQuerySchema.parse(query)
    const { policies, total } = await this.feesService.listPolicies(
      parsedQuery,
      user,
    )
    res.setHeader('x-total-count', String(total))
    return policies
  }

  @Get('policies/:id')
  @ApiOperation({ summary: 'Busca política de taxa por ID' })
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiOkResponse({ description: 'Política encontrada.' })
  @ApiNotFoundResponse({ description: 'Política não encontrada.' })
  @ApiQuery({ name: 'tenantId', required: false, type: String })
  @Permissions('fees:read')
  getPolicy(
    @Param() params: GetFeesByIdParamsDto,
    @CurrentUser() user: UserPayload,
    @Query('tenantId') tenantId?: string,
  ) {
    const { id } = byIdParamsSchema.parse(params)
    return this.feesService.getPolicyById(id, user, tenantId)
  }

  @Patch('policies/:id')
  @ApiOperation({
    summary: 'Atualiza política de taxa (tenant/manager entra em aprovação)',
  })
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiOkResponse({ description: 'Política atualizada com sucesso.' })
  @ApiBadRequestResponse({ description: 'Payload inválido.' })
  @ApiNotFoundResponse({ description: 'Política não encontrada.' })
  @Permissions('fees:manage')
  updatePolicy(
    @Param() params: GetFeesByIdParamsDto,
    @Body() body: UpdateFeePolicyDto,
    @CurrentUser() user: UserPayload,
  ) {
    const { id } = byIdParamsSchema.parse(params)
    return this.feesService.updatePolicy(
      id,
      updateFeePolicySchema.parse(body),
      user,
    )
  }

  @Patch('policies/:id/approve')
  @ApiOperation({
    summary: 'Aprova política de taxa pendente (platform admin)',
  })
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiQuery({ name: 'tenantId', required: true, type: String })
  @Permissions('fees:approve')
  approvePolicy(
    @Param() params: GetFeesByIdParamsDto,
    @CurrentUser() user: UserPayload,
    @Query('tenantId') tenantId: string,
  ) {
    const { id } = byIdParamsSchema.parse(params)
    return this.feesService.approvePolicy(id, user, tenantId)
  }

  @Patch('policies/:id/reject')
  @ApiOperation({
    summary: 'Rejeita política de taxa pendente (platform admin)',
  })
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiQuery({ name: 'tenantId', required: true, type: String })
  @Permissions('fees:approve')
  rejectPolicy(
    @Param() params: GetFeesByIdParamsDto,
    @Body() body: { reason: string },
    @CurrentUser() user: UserPayload,
    @Query('tenantId') tenantId: string,
  ) {
    const { id } = byIdParamsSchema.parse(params)
    return this.feesService.rejectPolicy(
      id,
      rejectFeePolicySchema.parse(body),
      user,
      tenantId,
    )
  }

  @Patch('default-plan')
  @ApiOperation({
    summary: 'Define plano padrão de taxas (apenas platform admin)',
  })
  @ApiOkResponse({ description: 'Plano padrão atualizado com sucesso.' })
  @ApiBadRequestResponse({ description: 'Payload inválido.' })
  @ApiNotFoundResponse({ description: 'Plano não encontrado.' })
  @Permissions('fees:global-manage')
  setDefaultPlan(
    @Body() body: SetDefaultFeePlanDto,
    @CurrentUser() user: UserPayload,
  ) {
    return this.feesService.setDefaultPlan(
      setDefaultFeePlanSchema.parse(body),
      user,
    )
  }

  @Get('effective-policy')
  @ApiOperation({
    summary:
      'Resolve política efetiva de taxa em camadas (base + additional + account)',
  })
  @ApiOkResponse({ description: 'Política efetiva resolvida.' })
  @Permissions('fees:read')
  resolveEffectivePolicy(
    @Query() query: ResolveEffectiveFeePolicyQueryDto,
    @CurrentUser() user: UserPayload,
  ) {
    return this.feesService.resolveEffectivePolicy(
      resolveEffectiveFeePolicyQuerySchema.parse(query),
      user,
    )
  }
}
