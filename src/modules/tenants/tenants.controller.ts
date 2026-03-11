import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  Res,
} from '@nestjs/common'
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiExtraModels,
  ApiForbiddenResponse,
  ApiInternalServerErrorResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
  getSchemaPath,
} from '@nestjs/swagger'
import type { Response } from 'express'

import { Permissions } from '@/modules/auth/decorators/permissions.decorator'
import { Roles } from '@/modules/auth/decorators/roles.decorator'
import { Scopes } from '@/modules/auth/decorators/scopes.decorator'
import { CreateTenantDto } from '@/modules/tenants/dtos/create-tenant.dto'
import { CreateTenantResponseDto } from '@/modules/tenants/dtos/create-tenant-response.dto'
import { GetTenantParamsDto } from '@/modules/tenants/dtos/get-tenant-params.dto'
import { ListTenantsParamsDto } from '@/modules/tenants/dtos/list-tenants-params.dto'
import { TenantResponseDto } from '@/modules/tenants/dtos/tenant-response.dto'
import { UpdateTenantDto } from '@/modules/tenants/dtos/update-tenant.dto'
import { UpdateTenantResponseDto } from '@/modules/tenants/dtos/update-tenant-response.dto'
import {
  createTenantSchema,
  tenantByIdParamsSchema,
  tenantsPaginationQuerySchema,
  updateTenantSchema,
} from '@/modules/tenants/schemas/tenants.schema'
import { TenantsService } from '@/modules/tenants/tenants.service'

@ApiTags('Tenants')
@ApiExtraModels(
  CreateTenantDto,
  UpdateTenantDto,
  ListTenantsParamsDto,
  GetTenantParamsDto,
  CreateTenantResponseDto,
  UpdateTenantResponseDto,
  TenantResponseDto,
)
@ApiUnauthorizedResponse({
  description: 'Token ausente, inválido ou expirado.',
})
@ApiForbiddenResponse({
  description: 'Acesso permitido apenas para admin com escopo platform.',
})
@Scopes('platform')
@Roles('ADMIN')
@Controller('tenants')
export class TenantsController {
  constructor(private readonly tenantsService: TenantsService) {}

  @Post()
  @ApiOperation({ summary: 'Cria um tenant' })
  @ApiBody({
    type: CreateTenantDto,
    examples: {
      default: {
        value: {
          name: 'Tenant Demo LTDA',
          slug: 'demo',
          status: 'ACTIVE',
        },
      },
    },
  })
  @ApiCreatedResponse({
    description: 'Tenant criado com sucesso.',
    type: CreateTenantResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Payload inválido.',
  })
  @ApiConflictResponse({
    description: 'Slug de tenant já em uso.',
  })
  @ApiInternalServerErrorResponse({
    description: 'Erro interno inesperado.',
  })
  @Permissions('tenants:create')
  create(@Body() body: CreateTenantDto) {
    return this.tenantsService.create(createTenantSchema.parse(body))
  }

  @Get()
  @ApiOperation({ summary: 'Lista tenants da plataforma' })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 20 })
  @ApiQuery({ name: 'name', required: false, example: 'Demo' })
  @ApiQuery({ name: 'slug', required: false, example: 'demo' })
  @ApiQuery({ name: 'status', required: false, example: 'ACTIVE' })
  @ApiOkResponse({
    description: 'Lista de tenants.',
    type: TenantResponseDto,
    isArray: true,
    headers: {
      'x-total-count': {
        description: 'Total de tenants encontrados com os filtros aplicados.',
        schema: { type: 'integer', example: 4 },
      },
    },
    schema: {
      type: 'array',
      items: { $ref: getSchemaPath(TenantResponseDto) },
      example: [
        {
          id: '1e87da8d-a434-4f16-8ca9-586fce9dd45d',
          name: 'Tenant Demo LTDA',
          slug: 'demo',
          status: 'ACTIVE',
          primaryDomainId: null,
          createdAt: '2026-03-02T14:35:00.000Z',
          updatedAt: '2026-03-02T14:35:00.000Z',
          deletedAt: null,
        },
      ],
    },
  })
  @ApiInternalServerErrorResponse({
    description: 'Erro interno inesperado.',
  })
  @Permissions('tenants:read')
  async findAll(
    @Query() query: ListTenantsParamsDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const parsedQuery = tenantsPaginationQuerySchema.parse(query)
    const { tenants, total } = await this.tenantsService.findAll(parsedQuery)
    res.setHeader('x-total-count', String(total))
    return tenants
  }

  @Get(':id')
  @ApiOperation({ summary: 'Busca tenant por ID' })
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiOkResponse({
    description: 'Tenant encontrado.',
    type: TenantResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Tenant não encontrado.',
  })
  @ApiInternalServerErrorResponse({
    description: 'Erro interno inesperado.',
  })
  @Permissions('tenants:read')
  findById(@Param() params: GetTenantParamsDto) {
    const { id } = tenantByIdParamsSchema.parse(params)
    return this.tenantsService.findById(id)
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Atualiza tenant por ID' })
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiBody({
    type: UpdateTenantDto,
    examples: {
      default: {
        value: {
          name: 'Tenant Demo Atualizado LTDA',
          slug: 'demo-updated',
          status: 'SUSPENDED',
        },
      },
    },
  })
  @ApiOkResponse({
    description: 'Tenant atualizado com sucesso.',
    type: UpdateTenantResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Payload inválido.',
  })
  @ApiConflictResponse({
    description: 'Slug de tenant já em uso.',
  })
  @ApiNotFoundResponse({
    description: 'Tenant não encontrado.',
  })
  @ApiInternalServerErrorResponse({
    description: 'Erro interno inesperado.',
  })
  @Permissions('tenants:update')
  update(@Param() params: GetTenantParamsDto, @Body() body: UpdateTenantDto) {
    const { id } = tenantByIdParamsSchema.parse(params)
    return this.tenantsService.update(id, updateTenantSchema.parse(body))
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Remove tenant por ID (soft delete)' })
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiNoContentResponse({ description: 'Tenant removido com sucesso.' })
  @ApiNotFoundResponse({
    description: 'Tenant não encontrado.',
  })
  @ApiInternalServerErrorResponse({
    description: 'Erro interno inesperado.',
  })
  @Permissions('tenants:delete')
  async delete(@Param() params: GetTenantParamsDto) {
    const { id } = tenantByIdParamsSchema.parse(params)
    await this.tenantsService.delete(id)
  }
}
