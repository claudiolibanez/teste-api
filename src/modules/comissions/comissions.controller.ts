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
import { ComissionsService } from '@/modules/comissions/comissions.service'
import { CreateComissionPlanDto } from '@/modules/comissions/dtos/create-comission-plan.dto'
import { CreateComissionPolicyDto } from '@/modules/comissions/dtos/create-comission-policy.dto'
import { GetComissionsByIdParamsDto } from '@/modules/comissions/dtos/get-comissions-by-id-params.dto'
import { ListComissionPoliciesQueryDto } from '@/modules/comissions/dtos/list-comission-policies-query.dto'
import { ResolveEffectiveComissionPolicyQueryDto } from '@/modules/comissions/dtos/resolve-effective-comission-policy-query.dto'
import { SetDefaultComissionPlanDto } from '@/modules/comissions/dtos/set-default-comission-plan.dto'
import { UpdateComissionPlanDto } from '@/modules/comissions/dtos/update-comission-plan.dto'
import { UpdateComissionPolicyDto } from '@/modules/comissions/dtos/update-comission-policy.dto'
import {
  byIdParamsSchema,
  createComissionPlanSchema,
  createComissionPolicySchema,
  listComissionPoliciesQuerySchema,
  rejectComissionPolicySchema,
  resolveEffectiveComissionPolicyQuerySchema,
  setDefaultComissionPlanSchema,
  updateComissionPlanSchema,
  updateComissionPolicySchema,
} from '@/modules/comissions/schemas/comissions.schema'

@ApiTags('Comissions')
@ApiUnauthorizedResponse({
  description: 'Token ausente, inválido ou expirado.',
})
@ApiForbiddenResponse({
  description: 'Acesso restrito por escopo, role e permissões.',
})
@Scopes('platform', 'tenant')
@Roles('ADMIN', 'MANAGER')
@Controller('comissions')
export class ComissionsController {
  constructor(private readonly comissionsService: ComissionsService) {}

  @Post('plans')
  @ApiOperation({ summary: 'Cria plano de comissão (apenas platform admin)' })
  @ApiCreatedResponse({ description: 'Plano de comissão criado com sucesso.' })
  @ApiBadRequestResponse({ description: 'Payload inválido.' })
  @Permissions('comissions:global-manage')
  createPlan(
    @Body() body: CreateComissionPlanDto,
    @CurrentUser() user: UserPayload,
  ) {
    return this.comissionsService.createPlan(
      createComissionPlanSchema.parse(body),
      user,
    )
  }

  @Get('plans')
  @ApiOperation({ summary: 'Lista planos de comissão' })
  @ApiOkResponse({ description: 'Planos encontrados.' })
  @ApiQuery({ name: 'tenantId', required: false, type: String })
  @Permissions('comissions:read')
  listPlans(
    @CurrentUser() user: UserPayload,
    @Query('tenantId') tenantId?: string,
  ) {
    return this.comissionsService.listPlans(user, tenantId)
  }

  @Get('plans/:id')
  @ApiOperation({ summary: 'Busca plano de comissão por ID' })
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiOkResponse({ description: 'Plano encontrado.' })
  @ApiNotFoundResponse({ description: 'Plano não encontrado.' })
  @ApiQuery({ name: 'tenantId', required: false, type: String })
  @Permissions('comissions:read')
  getPlan(
    @Param() params: GetComissionsByIdParamsDto,
    @CurrentUser() user: UserPayload,
    @Query('tenantId') tenantId?: string,
  ) {
    const { id } = byIdParamsSchema.parse(params)
    return this.comissionsService.getPlanById(id, user, tenantId)
  }

  @Patch('plans/:id')
  @ApiOperation({
    summary: 'Atualiza plano de comissão (apenas platform admin)',
  })
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiOkResponse({ description: 'Plano atualizado com sucesso.' })
  @ApiBadRequestResponse({ description: 'Payload inválido.' })
  @ApiNotFoundResponse({ description: 'Plano não encontrado.' })
  @Permissions('comissions:global-manage')
  updatePlan(
    @Param() params: GetComissionsByIdParamsDto,
    @Body() body: UpdateComissionPlanDto,
    @CurrentUser() user: UserPayload,
  ) {
    const { id } = byIdParamsSchema.parse(params)
    return this.comissionsService.updatePlan(
      id,
      updateComissionPlanSchema.parse(body),
      user,
    )
  }

  @Post('policies')
  @ApiOperation({
    summary: 'Cria política de comissão (tenant/manager entra em aprovação)',
  })
  @ApiCreatedResponse({ description: 'Política criada com sucesso.' })
  @ApiBadRequestResponse({ description: 'Payload inválido.' })
  @Permissions('comissions:manage')
  createPolicy(
    @Body() body: CreateComissionPolicyDto,
    @CurrentUser() user: UserPayload,
  ) {
    return this.comissionsService.createPolicy(
      createComissionPolicySchema.parse(body),
      user,
    )
  }

  @Get('policies')
  @ApiOperation({ summary: 'Lista políticas de comissão' })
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
  @Permissions('comissions:read')
  async listPolicies(
    @Query() query: ListComissionPoliciesQueryDto,
    @CurrentUser() user: UserPayload,
    @Res({ passthrough: true }) res: Response,
  ) {
    const parsedQuery = listComissionPoliciesQuerySchema.parse(query)
    const { policies, total } = await this.comissionsService.listPolicies(
      parsedQuery,
      user,
    )
    res.setHeader('x-total-count', String(total))
    return policies
  }

  @Get('policies/:id')
  @ApiOperation({ summary: 'Busca política de comissão por ID' })
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiOkResponse({ description: 'Política encontrada.' })
  @ApiNotFoundResponse({ description: 'Política não encontrada.' })
  @ApiQuery({ name: 'tenantId', required: false, type: String })
  @Permissions('comissions:read')
  getPolicy(
    @Param() params: GetComissionsByIdParamsDto,
    @CurrentUser() user: UserPayload,
    @Query('tenantId') tenantId?: string,
  ) {
    const { id } = byIdParamsSchema.parse(params)
    return this.comissionsService.getPolicyById(id, user, tenantId)
  }

  @Patch('policies/:id')
  @ApiOperation({
    summary:
      'Atualiza política de comissão (tenant/manager entra em aprovação)',
  })
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiOkResponse({ description: 'Política atualizada com sucesso.' })
  @ApiBadRequestResponse({ description: 'Payload inválido.' })
  @ApiNotFoundResponse({ description: 'Política não encontrada.' })
  @Permissions('comissions:manage')
  updatePolicy(
    @Param() params: GetComissionsByIdParamsDto,
    @Body() body: UpdateComissionPolicyDto,
    @CurrentUser() user: UserPayload,
  ) {
    const { id } = byIdParamsSchema.parse(params)
    return this.comissionsService.updatePolicy(
      id,
      updateComissionPolicySchema.parse(body),
      user,
    )
  }

  @Patch('policies/:id/approve')
  @ApiOperation({
    summary: 'Aprova política de comissão pendente (platform admin)',
  })
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiQuery({ name: 'tenantId', required: true, type: String })
  @Permissions('comissions:approve')
  approvePolicy(
    @Param() params: GetComissionsByIdParamsDto,
    @CurrentUser() user: UserPayload,
    @Query('tenantId') tenantId: string,
  ) {
    const { id } = byIdParamsSchema.parse(params)
    return this.comissionsService.approvePolicy(id, user, tenantId)
  }

  @Patch('policies/:id/reject')
  @ApiOperation({
    summary: 'Rejeita política de comissão pendente (platform admin)',
  })
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiQuery({ name: 'tenantId', required: true, type: String })
  @Permissions('comissions:approve')
  rejectPolicy(
    @Param() params: GetComissionsByIdParamsDto,
    @Body() body: { reason: string },
    @CurrentUser() user: UserPayload,
    @Query('tenantId') tenantId: string,
  ) {
    const { id } = byIdParamsSchema.parse(params)
    return this.comissionsService.rejectPolicy(
      id,
      rejectComissionPolicySchema.parse(body),
      user,
      tenantId,
    )
  }

  @Patch('default-plan')
  @ApiOperation({
    summary: 'Define plano padrão de comissão (apenas platform admin)',
  })
  @ApiOkResponse({ description: 'Plano padrão atualizado com sucesso.' })
  @ApiBadRequestResponse({ description: 'Payload inválido.' })
  @ApiNotFoundResponse({ description: 'Plano não encontrado.' })
  @Permissions('comissions:global-manage')
  setDefaultPlan(
    @Body() body: SetDefaultComissionPlanDto,
    @CurrentUser() user: UserPayload,
  ) {
    return this.comissionsService.setDefaultPlan(
      setDefaultComissionPlanSchema.parse(body),
      user,
    )
  }

  @Get('effective-policy')
  @ApiOperation({
    summary:
      'Resolve política efetiva de comissão em camadas (base + additional + account)',
  })
  @ApiOkResponse({ description: 'Política efetiva resolvida.' })
  @Permissions('comissions:read')
  resolveEffectivePolicy(
    @Query() query: ResolveEffectiveComissionPolicyQueryDto,
    @CurrentUser() user: UserPayload,
  ) {
    return this.comissionsService.resolveEffectivePolicy(
      resolveEffectiveComissionPolicyQuerySchema.parse(query),
      user,
    )
  }
}
