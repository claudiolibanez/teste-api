import { Controller, Delete, Get, Param, Query } from '@nestjs/common'
import {
  ApiExtraModels,
  ApiForbiddenResponse,
  ApiInternalServerErrorResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger'

import { CurrentUser } from '@/modules/auth/decorators/current-user.decorator'
import type { UserPayload } from '@/modules/auth/strategies/jwt.strategy'
import { ListSessionsQueryDto } from '@/modules/sessions/dtos/list-sessions-query.dto'
import { ListSessionsResponseDto } from '@/modules/sessions/dtos/list-sessions-response.dto'
import { RevokeAllSessionsResponseDto } from '@/modules/sessions/dtos/revoke-all-sessions-response.dto'
import { RevokeSessionParamsDto } from '@/modules/sessions/dtos/revoke-session-params.dto'
import { RevokeSessionResponseDto } from '@/modules/sessions/dtos/revoke-session-response.dto'
import { SessionItemDto } from '@/modules/sessions/dtos/session-item.dto'
import {
  listSessionsQuerySchema,
  revokeSessionParamsSchema,
} from '@/modules/sessions/schemas/sessions.schema'
import { SessionsService } from '@/modules/sessions/sessions.service'

@ApiTags('Sessions')
@ApiExtraModels(
  ListSessionsQueryDto,
  RevokeSessionParamsDto,
  SessionItemDto,
  ListSessionsResponseDto,
  RevokeSessionResponseDto,
  RevokeAllSessionsResponseDto,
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
  description:
    'Sem permissão para gerenciar sessões de outro usuário (somente admin platform).',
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
@Controller('sessions')
export class SessionsController {
  constructor(private readonly sessionsService: SessionsService) {}

  @Get()
  @ApiOperation({
    summary:
      'Lista sessões do usuário logado. Admin platform pode listar por userId.',
  })
  @ApiQuery({
    name: 'userId',
    required: false,
    format: 'uuid',
    description:
      'Opcional. Se informado, somente admin com scope platform pode consultar outro usuário.',
    example: '8c8fce8f-c869-47d3-86f7-cf2d8d9e3f9b',
  })
  @ApiOkResponse({
    description: 'Sessões listadas com sucesso.',
    type: ListSessionsResponseDto,
    content: {
      'application/json': {
        example: {
          userId: '8c8fce8f-c869-47d3-86f7-cf2d8d9e3f9b',
          sessions: [
            {
              id: '6e6f554f-4ce4-40ac-b68d-7f5304f4a97b',
              userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X)',
              ipAddress: '187.23.14.10',
              deviceName: 'MacBook Pro',
              createdAt: '2026-03-02T13:10:00.000Z',
              lastSeenAt: '2026-03-02T14:15:00.000Z',
              expiresAt: '2026-03-09T13:10:00.000Z',
              revokedAt: null,
              mfaCompletedAt: '2026-03-02T13:12:00.000Z',
              mfaMethod: 'TOTP',
              mfaRememberedUntil: '2026-04-01T00:00:00.000Z',
              userId: '8c8fce8f-c869-47d3-86f7-cf2d8d9e3f9b',
              tenantId: '1e87da8d-a434-4f16-8ca9-586fce9dd45d',
            },
          ],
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
  list(@CurrentUser() user: UserPayload, @Query() query: ListSessionsQueryDto) {
    const parsedQuery = listSessionsQuerySchema.parse(query)
    return this.sessionsService.list(user, parsedQuery.userId)
  }

  @Delete(':id')
  @ApiOperation({
    summary:
      'Revoga uma sessão do usuário logado. Admin platform pode revogar sessão de outro usuário.',
  })
  @ApiParam({
    name: 'id',
    format: 'uuid',
    example: '6e6f554f-4ce4-40ac-b68d-7f5304f4a97b',
  })
  @ApiQuery({
    name: 'userId',
    required: false,
    format: 'uuid',
    description:
      'Opcional. Se informado, somente admin com scope platform pode revogar sessão de outro usuário.',
    example: '8c8fce8f-c869-47d3-86f7-cf2d8d9e3f9b',
  })
  @ApiOkResponse({
    description: 'Sessão revogada com sucesso.',
    type: RevokeSessionResponseDto,
    content: {
      'application/json': {
        example: {
          revoked: true,
          sessionId: '6e6f554f-4ce4-40ac-b68d-7f5304f4a97b',
          userId: '8c8fce8f-c869-47d3-86f7-cf2d8d9e3f9b',
          revokedAt: '2026-03-02T14:20:00.000Z',
        },
      },
    },
  })
  @ApiNotFoundResponse({
    description: 'Sessão não encontrada.',
    content: {
      'application/json': {
        example: {
          statusCode: 404,
          code: 'SESSION_NOT_FOUND',
          message: 'Sessão não encontrada.',
          details: {
            id: '6e6f554f-4ce4-40ac-b68d-7f5304f4a97b',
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
  revokeOne(
    @CurrentUser() user: UserPayload,
    @Param() params: RevokeSessionParamsDto,
    @Query() query: ListSessionsQueryDto,
  ) {
    const parsedParams = revokeSessionParamsSchema.parse(params)
    const parsedQuery = listSessionsQuerySchema.parse(query)
    return this.sessionsService.revokeOne(
      user,
      parsedParams.id,
      parsedQuery.userId,
    )
  }

  @Delete()
  @ApiOperation({
    summary:
      'Revoga todas as sessões do usuário logado. Admin platform pode revogar todas de outro usuário.',
  })
  @ApiQuery({
    name: 'userId',
    required: false,
    format: 'uuid',
    description:
      'Opcional. Se informado, somente admin com scope platform pode revogar sessões de outro usuário.',
    example: '8c8fce8f-c869-47d3-86f7-cf2d8d9e3f9b',
  })
  @ApiOkResponse({
    description: 'Sessões revogadas com sucesso.',
    type: RevokeAllSessionsResponseDto,
    content: {
      'application/json': {
        example: {
          userId: '8c8fce8f-c869-47d3-86f7-cf2d8d9e3f9b',
          revokedCount: 3,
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
  revokeAll(
    @CurrentUser() user: UserPayload,
    @Query() query: ListSessionsQueryDto,
  ) {
    const parsedQuery = listSessionsQuerySchema.parse(query)
    return this.sessionsService.revokeAll(user, parsedQuery.userId)
  }
}
