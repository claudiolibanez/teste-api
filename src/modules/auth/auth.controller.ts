import { Body, Controller, Get, Post, Query, Req } from '@nestjs/common'
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiExtraModels,
  ApiForbiddenResponse,
  ApiInternalServerErrorResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger'
import type { Request } from 'express'

import { AuthService } from '@/modules/auth/auth.service'
import { CurrentUser } from '@/modules/auth/decorators/current-user.decorator'
import { Permissions } from '@/modules/auth/decorators/permissions.decorator'
import { Public } from '@/modules/auth/decorators/route.public'
import { Scopes } from '@/modules/auth/decorators/scopes.decorator'
import { AuthMessageResponseDto } from '@/modules/auth/dtos/auth-message-response.dto'
import { ChangePasswordDto } from '@/modules/auth/dtos/change-password.dto'
import { ConfirmEmailQueryDto } from '@/modules/auth/dtos/confirm-email-query.dto'
import { ForgotPasswordDto } from '@/modules/auth/dtos/forgot-password.dto'
import { ResendVerifyEmailDto } from '@/modules/auth/dtos/resend-verify-email.dto'
import { ResetPasswordDto } from '@/modules/auth/dtos/reset-password.dto'
import { SignInDto } from '@/modules/auth/dtos/sign-in.dto'
import { SignInResponseDto } from '@/modules/auth/dtos/sign-in-response.dto'
import { SignUpDto } from '@/modules/auth/dtos/sign-up.dto'
import { SignUpResponseDto } from '@/modules/auth/dtos/sign-up-response.dto'
import { VerifyEmailDto } from '@/modules/auth/dtos/verify-email.dto'
import {
  changePasswordSchema,
  confirmEmailQuerySchema,
  forgotPasswordSchema,
  resendVerifyEmailSchema,
  resetPasswordSchema,
  signInSchema,
  signUpSchema,
  verifyEmailSchema,
} from '@/modules/auth/schemas/auth.schema'
import { type UserPayload } from '@/modules/auth/strategies/jwt.strategy'

@ApiTags('Auth')
@ApiExtraModels(
  SignInDto,
  SignInResponseDto,
  SignUpDto,
  SignUpResponseDto,
  ForgotPasswordDto,
  ResetPasswordDto,
  ChangePasswordDto,
  VerifyEmailDto,
  ConfirmEmailQueryDto,
  ResendVerifyEmailDto,
  AuthMessageResponseDto,
)
@ApiUnauthorizedResponse({
  description: 'Token ausente, inválido ou expirado.',
  content: {
    'application/json': {
      example: {
        statusCode: 401,
        code: 'INVALID_CREDENTIALS',
        message: 'E-mail ou senha inválidos.',
      },
    },
  },
})
@ApiForbiddenResponse({
  description: 'Acesso negado para o escopo/perfil atual.',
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
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('sign-in')
  @ApiOperation({ summary: 'Autentica usuário e retorna access token' })
  @ApiOkResponse({
    description: 'Autenticação realizada com sucesso.',
    type: SignInResponseDto,
    content: {
      'application/json': {
        example: {
          accessToken: 'eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9...',
          tokenType: 'Bearer',
          expiresIn: '15m',
        },
      },
    },
  })
  signIn(@Body() body: SignInDto, @Req() req: Request) {
    return this.authService.signIn(signInSchema.parse(body), {
      ip: req.ip,
      userAgent: req.header('user-agent'),
    })
  }

  @Public()
  @Post('sign-up')
  @ApiOperation({
    summary: 'Cadastro em tenant: cria account + user no tenant do subdomínio',
  })
  @ApiOkResponse({
    description: 'Cadastro realizado com sucesso.',
    type: SignUpResponseDto,
    content: {
      'application/json': {
        example: {
          message: 'Cadastro realizado com sucesso.',
          user: {
            id: '8c8fce8f-c869-47d3-86f7-cf2d8d9e3f9b',
            name: 'Maria Souza',
            email: 'maria@tenant.com',
            role: 'CLIENT',
            status: 'ACTIVE',
            isVerified: false,
            accountId: '4dd226f2-14cb-425a-bf36-e3b87f18b85d',
            tenantId: '1e87da8d-a434-4f16-8ca9-586fce9dd45d',
            scope: 'tenant',
            roles: ['CLIENT'],
            permissions: ['auth:me', 'auth:change-password'],
          },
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
        },
      },
    },
  })
  signUp(@Body() body: SignUpDto, @Req() req: Request) {
    return this.authService.signUp(signUpSchema.parse(body), {
      ip: req.ip,
      userAgent: req.header('user-agent'),
    })
  }

  @Public()
  @Post('forgot-password')
  @ApiOperation({
    summary: 'Solicita recuperação de senha e envia token por e-mail',
  })
  @ApiOkResponse({
    description: 'Solicitação processada.',
    type: AuthMessageResponseDto,
  })
  forgotPassword(@Body() body: ForgotPasswordDto, @Req() req: Request) {
    return this.authService.forgotPassword(forgotPasswordSchema.parse(body), {
      ip: req.ip,
      userAgent: req.header('user-agent'),
    })
  }

  @Public()
  @Post('reset-password')
  @ApiOperation({ summary: 'Redefine senha a partir de token de recuperação' })
  @ApiOkResponse({
    description: 'Senha redefinida com sucesso.',
    type: AuthMessageResponseDto,
    content: {
      'application/json': {
        example: {
          message: 'Senha redefinida com sucesso.',
        },
      },
    },
  })
  @ApiBadRequestResponse({
    description: 'Token inválido/expirado ou payload inválido.',
    content: {
      'application/json': {
        example: {
          statusCode: 400,
          code: 'INVALID_TOKEN',
          message: 'Token inválido ou expirado.',
        },
      },
    },
  })
  resetPassword(@Body() body: ResetPasswordDto) {
    return this.authService.resetPassword(resetPasswordSchema.parse(body))
  }

  @Scopes('platform', 'tenant')
  @Permissions('auth:change-password')
  @ApiBearerAuth('BearerAuth')
  @Post('change-password')
  @ApiOperation({ summary: 'Altera senha do usuário autenticado' })
  @ApiOkResponse({
    description: 'Senha alterada com sucesso.',
    type: AuthMessageResponseDto,
    content: {
      'application/json': {
        example: {
          message: 'Senha alterada com sucesso.',
        },
      },
    },
  })
  @ApiBadRequestResponse({
    description: 'Senha atual inválida.',
    content: {
      'application/json': {
        example: {
          statusCode: 400,
          code: 'INVALID_CURRENT_PASSWORD',
          message: 'Senha atual inválida.',
        },
      },
    },
  })
  changePassword(
    @CurrentUser() user: UserPayload,
    @Body() body: ChangePasswordDto,
  ) {
    return this.authService.changePassword(
      user,
      changePasswordSchema.parse(body),
    )
  }

  @Public()
  @Post('verify-email')
  @ApiOperation({ summary: 'Valida token e confirma e-mail da conta' })
  @ApiOkResponse({
    description: 'E-mail verificado com sucesso.',
    type: AuthMessageResponseDto,
    content: {
      'application/json': {
        example: {
          message: 'E-mail verificado com sucesso.',
        },
      },
    },
  })
  @ApiBadRequestResponse({
    description: 'Token inválido/expirado.',
    content: {
      'application/json': {
        example: {
          statusCode: 400,
          code: 'INVALID_TOKEN',
          message: 'Token inválido ou expirado.',
        },
      },
    },
  })
  verifyEmail(@Body() body: VerifyEmailDto) {
    return this.authService.verifyEmail(verifyEmailSchema.parse(body))
  }

  @Public()
  @Get('confirm-email')
  @ApiOperation({
    summary: 'Confirma e-mail por token em query (fluxo de link de e-mail)',
  })
  @ApiQuery({
    name: 'token',
    required: true,
    example: 'f3f80c8c48c0fd9a0d06f4cf9df8...',
  })
  @ApiOkResponse({
    description: 'E-mail confirmado com sucesso.',
    type: AuthMessageResponseDto,
    content: {
      'application/json': {
        example: {
          message: 'E-mail verificado com sucesso.',
        },
      },
    },
  })
  confirmEmail(@Query() query: ConfirmEmailQueryDto) {
    const parsed = confirmEmailQuerySchema.parse(query)
    return this.authService.verifyEmail({ token: parsed.token })
  }

  @Public()
  @Post('resend-verify-email')
  @ApiOperation({ summary: 'Reenvia token de verificação de e-mail' })
  @ApiOkResponse({
    description: 'Solicitação processada.',
    type: AuthMessageResponseDto,
    content: {
      'application/json': {
        example: {
          message:
            'Se existir uma conta pendente, enviamos um novo e-mail de confirmação.',
        },
      },
    },
  })
  resendVerifyEmail(@Body() body: ResendVerifyEmailDto, @Req() req: Request) {
    return this.authService.resendVerifyEmail(
      resendVerifyEmailSchema.parse(body),
      {
        ip: req.ip,
        userAgent: req.header('user-agent'),
      },
    )
  }
}
