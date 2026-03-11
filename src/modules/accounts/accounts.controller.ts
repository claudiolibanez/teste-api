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

import { AccountsService } from '@/modules/accounts/accounts.service'
import { AccountDetailsResponseDto } from '@/modules/accounts/dtos/account-details-response.dto'
import { AccountResponseDto } from '@/modules/accounts/dtos/account-response.dto'
import { CreateAccountDto } from '@/modules/accounts/dtos/create-account.dto'
import { CreateAccountResponseDto } from '@/modules/accounts/dtos/create-account-response.dto'
import { GetAccountParamsDto } from '@/modules/accounts/dtos/get-account-params.dto'
import { ListAccountsParamsDto } from '@/modules/accounts/dtos/list-accounts-params.dto'
import { RejectAccountDto } from '@/modules/accounts/dtos/reject-account.dto'
import { UpdateAccountDto } from '@/modules/accounts/dtos/update-account.dto'
import { UpdateAccountResponseDto } from '@/modules/accounts/dtos/update-account-response.dto'
import {
  accountByIdParamsSchema,
  accountsPaginationQuerySchema,
  createAccountSchema,
  rejectAccountSchema,
  updateAccountSchema,
} from '@/modules/accounts/schemas/accounts.schema'
import { CurrentUser } from '@/modules/auth/decorators/current-user.decorator'
import { Permissions } from '@/modules/auth/decorators/permissions.decorator'
import { Roles } from '@/modules/auth/decorators/roles.decorator'
import { Scopes } from '@/modules/auth/decorators/scopes.decorator'
import type { UserPayload } from '@/modules/auth/strategies/jwt.strategy'

@ApiTags('Accounts')
@ApiExtraModels(
  CreateAccountDto,
  UpdateAccountDto,
  ListAccountsParamsDto,
  GetAccountParamsDto,
  CreateAccountResponseDto,
  UpdateAccountResponseDto,
  AccountResponseDto,
  AccountDetailsResponseDto,
)
@ApiUnauthorizedResponse({
  description: 'Token ausente, inválido ou expirado.',
  content: {
    'application/json': {
      example: {
        statusCode: 401,
        message: 'Unauthorized',
      },
    },
  },
})
@ApiForbiddenResponse({
  description: 'Usuário autenticado sem permissão para o recurso.',
  content: {
    'application/json': {
      example: {
        statusCode: 403,
        code: 'INSUFFICIENT_ROLE_SCOPE',
        message: 'Acesso negado para o escopo/perfil atual.',
      },
    },
  },
})
@Scopes('platform', 'tenant')
@Roles('ADMIN', 'MANAGER')
@Controller('accounts')
export class AccountsController {
  constructor(private readonly accountsService: AccountsService) {}

  @Post()
  @ApiOperation({ summary: 'Cria uma conta no tenant corrente' })
  @ApiBody({
    type: CreateAccountDto,
    examples: {
      default: {
        value: {
          name: 'Empresa Demo LTDA',
          document: '12345678000199',
          personType: 'COMPANY',
          accountNumber: '00012345',
          accountNumberDv: '9',
          contactEmail: 'financeiro@demo.com',
          phoneNumber: '11999999999',
          isPoliticallyExposedPerson: false,
        },
      },
    },
  })
  @ApiCreatedResponse({
    description: 'Conta criada com sucesso.',
    type: CreateAccountResponseDto,
    schema: {
      allOf: [{ $ref: getSchemaPath(AccountResponseDto) }],
      example: {
        id: '4dd226f2-14cb-425a-bf36-e3b87f18b85d',
        name: 'Empresa Demo LTDA',
        document: '12345678000199',
        personType: 'COMPANY',
        status: 'ACTIVE',
        kind: 'STANDARD',
        accountNumber: '00012345',
        contactEmail: 'financeiro@demo.com',
        phoneNumber: '11999999999',
        tenantId: '1e87da8d-a434-4f16-8ca9-586fce9dd45d',
        createdAt: '2026-03-02T14:35:00.000Z',
        updatedAt: '2026-03-02T14:35:00.000Z',
      },
    },
    content: {
      'application/json': {
        example: {
          id: '4dd226f2-14cb-425a-bf36-e3b87f18b85d',
          name: 'Empresa Demo LTDA',
          document: '12345678000199',
          personType: 'COMPANY',
          status: 'ACTIVE',
          kind: 'STANDARD',
          accountNumber: '00012345',
          contactEmail: 'financeiro@demo.com',
          phoneNumber: '11999999999',
          tenantId: '1e87da8d-a434-4f16-8ca9-586fce9dd45d',
          createdAt: '2026-03-02T14:35:00.000Z',
          updatedAt: '2026-03-02T14:35:00.000Z',
        },
      },
    },
  })
  @ApiBadRequestResponse({
    description: 'Payload inválido.',
    content: {
      'application/json': {
        example: {
          statusCode: 400,
          code: 'VALIDATION_ERROR',
          message: 'Dados de entrada inválidos.',
        },
      },
    },
  })
  @ApiConflictResponse({
    description: 'Já existe conta com o número informado neste tenant.',
    content: {
      'application/json': {
        example: {
          statusCode: 409,
          code: 'ACCOUNT_NUMBER_ALREADY_IN_USE',
          message: 'Já existe conta com o número informado neste tenant.',
          details: {
            accountNumber: '00012345',
          },
        },
      },
    },
  })
  @ApiInternalServerErrorResponse({
    description: 'Erro interno inesperado.',
    content: {
      'application/json': {
        example: {
          statusCode: 500,
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Erro interno do servidor.',
        },
      },
    },
  })
  @Permissions('accounts:create')
  create(@Body() body: CreateAccountDto) {
    return this.accountsService.create(createAccountSchema.parse(body))
  }

  @Get()
  @ApiOperation({
    summary: 'Lista contas conforme escopo de acesso (platform ou tenant)',
  })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 20 })
  @ApiQuery({ name: 'name', required: false, example: 'Empresa Demo' })
  @ApiQuery({ name: 'document', required: false, example: '12345678000199' })
  @ApiQuery({ name: 'personType', required: false, example: 'COMPANY' })
  @ApiQuery({ name: 'status', required: false, example: 'ACTIVE' })
  @ApiQuery({ name: 'kind', required: false, example: 'STANDARD' })
  @ApiQuery({ name: 'accountNumber', required: false, example: '00012345' })
  @ApiQuery({
    name: 'contactEmail',
    required: false,
    example: 'financeiro@demo.com',
  })
  @ApiQuery({ name: 'phoneNumber', required: false, example: '11999999999' })
  @ApiOkResponse({
    description: 'Lista de contas.',
    type: AccountResponseDto,
    isArray: true,
    headers: {
      'x-total-count': {
        description: 'Total de contas encontradas com os filtros aplicados.',
        schema: { type: 'integer', example: 12 },
      },
    },
    schema: {
      type: 'array',
      items: { $ref: getSchemaPath(AccountResponseDto) },
      example: [
        {
          id: '4dd226f2-14cb-425a-bf36-e3b87f18b85d',
          name: 'Empresa Demo LTDA',
          document: '12345678000199',
          personType: 'COMPANY',
          status: 'ACTIVE',
          kind: 'STANDARD',
          accountNumber: '00012345',
          contactEmail: 'financeiro@demo.com',
          phoneNumber: '11999999999',
          tenantId: '1e87da8d-a434-4f16-8ca9-586fce9dd45d',
          createdAt: '2026-03-02T14:35:00.000Z',
          updatedAt: '2026-03-02T14:35:00.000Z',
        },
      ],
    },
    content: {
      'application/json': {
        example: [
          {
            id: '4dd226f2-14cb-425a-bf36-e3b87f18b85d',
            name: 'Empresa Demo LTDA',
            document: '12345678000199',
            personType: 'COMPANY',
            status: 'ACTIVE',
            kind: 'STANDARD',
            accountNumber: '00012345',
            contactEmail: 'financeiro@demo.com',
            phoneNumber: '11999999999',
            tenantId: '1e87da8d-a434-4f16-8ca9-586fce9dd45d',
            createdAt: '2026-03-02T14:35:00.000Z',
            updatedAt: '2026-03-02T14:35:00.000Z',
          },
        ],
      },
    },
  })
  @ApiInternalServerErrorResponse({
    description: 'Erro interno inesperado.',
    content: {
      'application/json': {
        example: {
          statusCode: 500,
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Erro interno do servidor.',
        },
      },
    },
  })
  @Permissions('accounts:read')
  async findAll(
    @CurrentUser() user: UserPayload,
    @Query() query: ListAccountsParamsDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const parsedQuery = accountsPaginationQuerySchema.parse(query)
    const { accounts, total } = await this.accountsService.findAll(
      parsedQuery,
      user,
    )
    res.setHeader('x-total-count', String(total))
    return accounts
  }

  @Get(':id')
  @ApiOperation({
    summary:
      'Busca conta por ID conforme escopo de acesso (platform ou tenant)',
  })
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiOkResponse({
    description: 'Conta encontrada.',
    type: AccountDetailsResponseDto,
    schema: {
      allOf: [{ $ref: getSchemaPath(AccountDetailsResponseDto) }],
      example: {
        id: '4dd226f2-14cb-425a-bf36-e3b87f18b85d',
        name: 'Empresa Demo LTDA',
        legalName: 'Empresa Demo LTDA',
        tradingName: 'Demo',
        socialName: null,
        motherName: null,
        birthDate: null,
        document: '12345678000199',
        personType: 'COMPANY',
        status: 'ACTIVE',
        kind: 'STANDARD',
        accountNumber: '00012345',
        accountNumberDv: '9',
        contactEmail: 'financeiro@demo.com',
        phoneNumber: '11999999999',
        isPoliticallyExposedPerson: false,
        tenantId: '1e87da8d-a434-4f16-8ca9-586fce9dd45d',
        createdAt: '2026-03-02T14:35:00.000Z',
        updatedAt: '2026-03-02T14:35:00.000Z',
      },
    },
    content: {
      'application/json': {
        example: {
          id: '4dd226f2-14cb-425a-bf36-e3b87f18b85d',
          name: 'Empresa Demo LTDA',
          legalName: 'Empresa Demo LTDA',
          tradingName: 'Demo',
          socialName: null,
          motherName: null,
          birthDate: null,
          document: '12345678000199',
          personType: 'COMPANY',
          status: 'ACTIVE',
          kind: 'STANDARD',
          accountNumber: '00012345',
          accountNumberDv: '9',
          contactEmail: 'financeiro@demo.com',
          phoneNumber: '11999999999',
          isPoliticallyExposedPerson: false,
          tenantId: '1e87da8d-a434-4f16-8ca9-586fce9dd45d',
          createdAt: '2026-03-02T14:35:00.000Z',
          updatedAt: '2026-03-02T14:35:00.000Z',
        },
      },
    },
  })
  @ApiNotFoundResponse({
    description: 'Conta não encontrada.',
    content: {
      'application/json': {
        example: {
          statusCode: 404,
          code: 'ACCOUNT_NOT_FOUND',
          message: 'Conta não encontrada.',
          details: {
            id: '4dd226f2-14cb-425a-bf36-e3b87f18b85d',
          },
        },
      },
    },
  })
  @ApiInternalServerErrorResponse({
    description: 'Erro interno inesperado.',
    content: {
      'application/json': {
        example: {
          statusCode: 500,
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Erro interno do servidor.',
        },
      },
    },
  })
  @Permissions('accounts:read')
  findById(
    @CurrentUser() user: UserPayload,
    @Param() params: GetAccountParamsDto,
  ) {
    const { id } = accountByIdParamsSchema.parse(params)
    return this.accountsService.findById(id, user)
  }

  @Patch(':id')
  @Scopes('platform')
  @Roles('ADMIN')
  @ApiOperation({
    summary: 'Atualiza conta por ID (apenas admin de escopo platform)',
  })
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiBody({
    type: UpdateAccountDto,
    examples: {
      default: {
        value: {
          name: 'Empresa Demo LTDA Atualizada',
          contactEmail: 'financeiro+novo@demo.com',
          phoneNumber: '11988888888',
          status: 'ACTIVE',
        },
      },
    },
  })
  @ApiOkResponse({
    description: 'Conta atualizada com sucesso.',
    type: UpdateAccountResponseDto,
    schema: {
      allOf: [{ $ref: getSchemaPath(AccountResponseDto) }],
      example: {
        id: '4dd226f2-14cb-425a-bf36-e3b87f18b85d',
        name: 'Empresa Demo LTDA Atualizada',
        document: '12345678000199',
        personType: 'COMPANY',
        status: 'ACTIVE',
        kind: 'STANDARD',
        accountNumber: '00012345',
        contactEmail: 'financeiro+novo@demo.com',
        phoneNumber: '11988888888',
        tenantId: '1e87da8d-a434-4f16-8ca9-586fce9dd45d',
        createdAt: '2026-03-02T14:35:00.000Z',
        updatedAt: '2026-03-02T15:05:00.000Z',
      },
    },
  })
  @ApiBadRequestResponse({
    description: 'Payload inválido.',
    content: {
      'application/json': {
        example: {
          statusCode: 400,
          code: 'VALIDATION_ERROR',
          message: 'Dados de entrada inválidos.',
        },
      },
    },
  })
  @ApiConflictResponse({
    description: 'Já existe conta com o número informado neste tenant.',
    content: {
      'application/json': {
        example: {
          statusCode: 409,
          code: 'ACCOUNT_NUMBER_ALREADY_IN_USE',
          message: 'Já existe conta com o número informado neste tenant.',
          details: {
            accountNumber: '00012345',
          },
        },
      },
    },
  })
  @ApiNotFoundResponse({
    description: 'Conta não encontrada.',
    content: {
      'application/json': {
        example: {
          statusCode: 404,
          code: 'ACCOUNT_NOT_FOUND',
          message: 'Conta não encontrada.',
          details: {
            id: '4dd226f2-14cb-425a-bf36-e3b87f18b85d',
          },
        },
      },
    },
  })
  @ApiInternalServerErrorResponse({
    description: 'Erro interno inesperado.',
    content: {
      'application/json': {
        example: {
          statusCode: 500,
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Erro interno do servidor.',
        },
      },
    },
  })
  @Permissions('accounts:update')
  update(
    @CurrentUser() user: UserPayload,
    @Param() params: GetAccountParamsDto,
    @Body() body: UpdateAccountDto,
  ) {
    const { id } = accountByIdParamsSchema.parse(params)
    return this.accountsService.update(
      id,
      updateAccountSchema.parse(body),
      user,
    )
  }

  @Patch(':id/approve')
  @Roles('ADMIN')
  @ApiOperation({
    summary:
      'Aprova conta no workflow (tenant admin aprova etapa 1, platform admin aprova etapa 2)',
  })
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiOkResponse({ description: 'Conta aprovada na etapa correspondente.' })
  @ApiNotFoundResponse({ description: 'Conta não encontrada.' })
  @ApiConflictResponse({
    description: 'Conta em estado inválido para aprovação.',
  })
  @Permissions('accounts:approve')
  approve(
    @CurrentUser() user: UserPayload,
    @Param() params: GetAccountParamsDto,
  ) {
    const { id } = accountByIdParamsSchema.parse(params)
    return this.accountsService.approve(id, user)
  }

  @Patch(':id/reject')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Recusa conta no workflow de aprovação' })
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiOkResponse({ description: 'Conta recusada com sucesso.' })
  @ApiNotFoundResponse({ description: 'Conta não encontrada.' })
  @Permissions('accounts:approve')
  reject(
    @CurrentUser() user: UserPayload,
    @Param() params: GetAccountParamsDto,
    @Body() body: RejectAccountDto,
  ) {
    const { id } = accountByIdParamsSchema.parse(params)
    return this.accountsService.reject(
      id,
      rejectAccountSchema.parse(body),
      user,
    )
  }

  @Patch(':id/block')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Bloqueia conta ativa' })
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiOkResponse({ description: 'Conta bloqueada com sucesso.' })
  @ApiNotFoundResponse({ description: 'Conta não encontrada.' })
  @ApiConflictResponse({
    description: 'Conta não pode ser bloqueada no estado atual.',
  })
  @Permissions('accounts:approve')
  block(
    @CurrentUser() user: UserPayload,
    @Param() params: GetAccountParamsDto,
  ) {
    const { id } = accountByIdParamsSchema.parse(params)
    return this.accountsService.block(id, user)
  }

  @Delete(':id')
  @Scopes('platform')
  @Roles('ADMIN')
  @HttpCode(204)
  @ApiOperation({
    summary: 'Remove conta por ID (apenas admin de escopo platform)',
  })
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiNoContentResponse({ description: 'Conta removida com sucesso.' })
  @ApiNotFoundResponse({
    description: 'Conta não encontrada.',
    content: {
      'application/json': {
        example: {
          statusCode: 404,
          code: 'ACCOUNT_NOT_FOUND',
          message: 'Conta não encontrada.',
          details: {
            id: '4dd226f2-14cb-425a-bf36-e3b87f18b85d',
          },
        },
      },
    },
  })
  @ApiInternalServerErrorResponse({
    description: 'Erro interno inesperado.',
    content: {
      'application/json': {
        example: {
          statusCode: 500,
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Erro interno do servidor.',
        },
      },
    },
  })
  @Permissions('accounts:delete')
  async delete(
    @CurrentUser() user: UserPayload,
    @Param() params: GetAccountParamsDto,
  ) {
    const { id } = accountByIdParamsSchema.parse(params)
    await this.accountsService.delete(id, user)
  }
}
