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

import { CurrentUser } from '@/modules/auth/decorators/current-user.decorator'
import { Permissions } from '@/modules/auth/decorators/permissions.decorator'
import { Roles } from '@/modules/auth/decorators/roles.decorator'
import { Scopes } from '@/modules/auth/decorators/scopes.decorator'
import type { UserPayload } from '@/modules/auth/strategies/jwt.strategy'
import { CreateUserDto } from '@/modules/users/dtos/create-user.dto'
import { CreateUserResponseDto } from '@/modules/users/dtos/create-user-response.dto'
import { GetUserParamsDto } from '@/modules/users/dtos/get-user-params.dto'
import { ListUsersParamsDto } from '@/modules/users/dtos/list-users-params.dto'
import { UpdateUserDto } from '@/modules/users/dtos/update-user.dto'
import { UpdateUserResponseDto } from '@/modules/users/dtos/update-user-response.dto'
import { UserResponseDto } from '@/modules/users/dtos/user-response.dto'
import {
  createUserSchema,
  updateUserSchema,
  userByIdParamsSchema,
  usersPaginationQuerySchema,
} from '@/modules/users/schemas/users.schema'
import { UsersService } from '@/modules/users/users.service'

@ApiTags('Users')
@ApiExtraModels(
  CreateUserDto,
  UpdateUserDto,
  ListUsersParamsDto,
  GetUserParamsDto,
  CreateUserResponseDto,
  UpdateUserResponseDto,
  UserResponseDto,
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
@Roles('ADMIN')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  @ApiOperation({ summary: 'Cria um usuário no tenant corrente' })
  @ApiBody({
    type: CreateUserDto,
    examples: {
      default: {
        value: {
          name: 'Maria Souza',
          email: 'maria@tenant.com',
          password: 'StrongPass#123',
          role: 'MANAGER',
          status: 'ACTIVE',
          isVerified: true,
        },
      },
    },
  })
  @ApiCreatedResponse({
    description: 'Usuário criado com sucesso.',
    type: CreateUserResponseDto,
    schema: {
      allOf: [{ $ref: getSchemaPath(CreateUserResponseDto) }],
      example: {
        id: '8c8fce8f-c869-47d3-86f7-cf2d8d9e3f9b',
        name: 'Maria Souza',
        email: 'maria@tenant.com',
        role: 'MANAGER',
        status: 'ACTIVE',
        isVerified: true,
        accountId: null,
        tenantId: '1e87da8d-a434-4f16-8ca9-586fce9dd45d',
        createdAt: '2026-03-02T14:30:00.000Z',
        updatedAt: '2026-03-02T14:30:00.000Z',
      },
    },
    content: {
      'application/json': {
        example: {
          id: '8c8fce8f-c869-47d3-86f7-cf2d8d9e3f9b',
          name: 'Maria Souza',
          email: 'maria@tenant.com',
          role: 'MANAGER',
          status: 'ACTIVE',
          isVerified: true,
          accountId: null,
          tenantId: '1e87da8d-a434-4f16-8ca9-586fce9dd45d',
          createdAt: '2026-03-02T14:30:00.000Z',
          updatedAt: '2026-03-02T14:30:00.000Z',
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
    description: 'Já existe usuário com o e-mail informado.',
    content: {
      'application/json': {
        example: {
          statusCode: 409,
          code: 'USER_EMAIL_ALREADY_IN_USE',
          message: 'Já existe usuário com o e-mail informado.',
          details: {
            email: 'maria@tenant.com',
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
  @Permissions('users:create')
  create(@Body() body: CreateUserDto) {
    return this.usersService.create(createUserSchema.parse(body))
  }

  @Get()
  @ApiOperation({
    summary: 'Lista usuários conforme escopo de acesso (platform ou tenant)',
  })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 20 })
  @ApiQuery({ name: 'name', required: false, example: 'Maria' })
  @ApiQuery({ name: 'email', required: false, example: 'maria@tenant.com' })
  @ApiQuery({ name: 'role', required: false, example: 'MANAGER' })
  @ApiQuery({ name: 'status', required: false, example: 'ACTIVE' })
  @ApiQuery({ name: 'isVerified', required: false, example: true })
  @ApiQuery({
    name: 'accountId',
    required: false,
    example: '4dd226f2-14cb-425a-bf36-e3b87f18b85d',
  })
  @ApiOkResponse({
    description: 'Lista de usuários.',
    type: UserResponseDto,
    isArray: true,
    headers: {
      'x-total-count': {
        description: 'Total de usuários encontrados com os filtros aplicados.',
        schema: { type: 'integer', example: 42 },
      },
    },
    schema: {
      type: 'array',
      items: { $ref: getSchemaPath(UserResponseDto) },
      example: [
        {
          id: '8c8fce8f-c869-47d3-86f7-cf2d8d9e3f9b',
          name: 'Maria Souza',
          email: 'maria@tenant.com',
          role: 'MANAGER',
          status: 'ACTIVE',
          isVerified: true,
          accountId: null,
          tenantId: '1e87da8d-a434-4f16-8ca9-586fce9dd45d',
          createdAt: '2026-03-02T14:30:00.000Z',
          updatedAt: '2026-03-02T14:30:00.000Z',
        },
      ],
    },
    content: {
      'application/json': {
        example: [
          {
            id: '8c8fce8f-c869-47d3-86f7-cf2d8d9e3f9b',
            name: 'Maria Souza',
            email: 'maria@tenant.com',
            role: 'MANAGER',
            status: 'ACTIVE',
            isVerified: true,
            accountId: null,
            tenantId: '1e87da8d-a434-4f16-8ca9-586fce9dd45d',
            createdAt: '2026-03-02T14:30:00.000Z',
            updatedAt: '2026-03-02T14:30:00.000Z',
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
  @Permissions('users:read')
  async findAll(
    @CurrentUser() user: UserPayload,
    @Query() query: ListUsersParamsDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const parsedQuery = usersPaginationQuerySchema.parse(query)
    const { users, total } = await this.usersService.findAll(parsedQuery, user)
    res.setHeader('x-total-count', String(total))
    return users
  }

  @Get(':id')
  @ApiOperation({
    summary:
      'Busca usuário por ID conforme escopo de acesso (platform ou tenant)',
  })
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiOkResponse({
    description: 'Usuário encontrado.',
    type: UserResponseDto,
    schema: {
      allOf: [{ $ref: getSchemaPath(UserResponseDto) }],
      example: {
        id: '8c8fce8f-c869-47d3-86f7-cf2d8d9e3f9b',
        name: 'Maria Souza',
        email: 'maria@tenant.com',
        role: 'MANAGER',
        status: 'ACTIVE',
        isVerified: true,
        accountId: null,
        tenantId: '1e87da8d-a434-4f16-8ca9-586fce9dd45d',
        createdAt: '2026-03-02T14:30:00.000Z',
        updatedAt: '2026-03-02T14:30:00.000Z',
      },
    },
    content: {
      'application/json': {
        example: {
          id: '8c8fce8f-c869-47d3-86f7-cf2d8d9e3f9b',
          name: 'Maria Souza',
          email: 'maria@tenant.com',
          role: 'MANAGER',
          status: 'ACTIVE',
          isVerified: true,
          accountId: null,
          tenantId: '1e87da8d-a434-4f16-8ca9-586fce9dd45d',
          createdAt: '2026-03-02T14:30:00.000Z',
          updatedAt: '2026-03-02T14:30:00.000Z',
        },
      },
    },
  })
  @ApiNotFoundResponse({
    description: 'Usuário não encontrado.',
    content: {
      'application/json': {
        example: {
          statusCode: 404,
          code: 'USER_NOT_FOUND',
          message: 'Usuário não encontrado.',
          details: {
            id: '8c8fce8f-c869-47d3-86f7-cf2d8d9e3f9b',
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
  @Permissions('users:read')
  findById(
    @CurrentUser() user: UserPayload,
    @Param() params: GetUserParamsDto,
  ) {
    const { id } = userByIdParamsSchema.parse(params)
    return this.usersService.findById(id, user)
  }

  @Patch(':id')
  @Scopes('platform')
  @Roles('ADMIN')
  @ApiOperation({
    summary: 'Atualiza usuário por ID (apenas admin de escopo platform)',
  })
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiBody({
    type: UpdateUserDto,
    examples: {
      default: {
        value: {
          name: 'Maria Souza Atualizada',
          role: 'ADMIN',
          status: 'ACTIVE',
          isVerified: true,
        },
      },
    },
  })
  @ApiOkResponse({
    description: 'Usuário atualizado com sucesso.',
    type: UpdateUserResponseDto,
    schema: {
      allOf: [{ $ref: getSchemaPath(UpdateUserResponseDto) }],
      example: {
        id: '8c8fce8f-c869-47d3-86f7-cf2d8d9e3f9b',
        name: 'Maria Souza Atualizada',
        email: 'maria@tenant.com',
        role: 'ADMIN',
        status: 'ACTIVE',
        isVerified: true,
        accountId: null,
        tenantId: '1e87da8d-a434-4f16-8ca9-586fce9dd45d',
        createdAt: '2026-03-02T14:30:00.000Z',
        updatedAt: '2026-03-02T15:00:00.000Z',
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
    description: 'Já existe usuário com o e-mail informado.',
    content: {
      'application/json': {
        example: {
          statusCode: 409,
          code: 'USER_EMAIL_ALREADY_IN_USE',
          message: 'Já existe usuário com o e-mail informado.',
          details: {
            email: 'maria@tenant.com',
          },
        },
      },
    },
  })
  @ApiNotFoundResponse({
    description: 'Usuário não encontrado.',
    content: {
      'application/json': {
        example: {
          statusCode: 404,
          code: 'USER_NOT_FOUND',
          message: 'Usuário não encontrado.',
          details: {
            id: '8c8fce8f-c869-47d3-86f7-cf2d8d9e3f9b',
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
  @Permissions('users:update')
  update(
    @CurrentUser() user: UserPayload,
    @Param() params: GetUserParamsDto,
    @Body() body: UpdateUserDto,
  ) {
    const { id } = userByIdParamsSchema.parse(params)
    return this.usersService.update(id, updateUserSchema.parse(body), user)
  }

  @Delete(':id')
  @Scopes('platform')
  @Roles('ADMIN')
  @HttpCode(204)
  @ApiOperation({
    summary: 'Remove usuário por ID (apenas admin de escopo platform)',
  })
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiNoContentResponse({ description: 'Usuário removido com sucesso.' })
  @ApiNotFoundResponse({
    description: 'Usuário não encontrado.',
    content: {
      'application/json': {
        example: {
          statusCode: 404,
          code: 'USER_NOT_FOUND',
          message: 'Usuário não encontrado.',
          details: {
            id: '8c8fce8f-c869-47d3-86f7-cf2d8d9e3f9b',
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
  @Permissions('users:delete')
  async delete(
    @CurrentUser() user: UserPayload,
    @Param() params: GetUserParamsDto,
  ) {
    const { id } = userByIdParamsSchema.parse(params)
    await this.usersService.delete(id, user)
  }
}
