import { createHash, randomInt } from 'node:crypto'

import { Injectable } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'

import { AppHttpException } from '@/common/errors/app-http.exception'
import { TokenType } from '@/generated/prisma/enums'
import { AccountsService } from '@/modules/accounts/accounts.service'
import { createAccountSchema } from '@/modules/accounts/schemas/accounts.schema'
import type {
  ChangePasswordInput,
  ForgotPasswordInput,
  ResendVerifyEmailInput,
  ResetPasswordInput,
  SignInInput,
  SignUpInput,
  VerifyEmailInput,
} from '@/modules/auth/schemas/auth.schema'
import type { UserPayload } from '@/modules/auth/strategies/jwt.strategy'
import { EnvService } from '@/modules/env/env.service'
import { HasherService } from '@/modules/hasher/hasher.service'
import { LoggerService } from '@/modules/logger/logger.service'
import { MailerService } from '@/modules/mailer/mailer.service'
import { PrismaService } from '@/modules/prisma/prisma.service'
import { TenancyService } from '@/modules/tenancy/tenancy.service'
import { TokensService } from '@/modules/tokens/tokens.service'
import { createUserSchema } from '@/modules/users/schemas/users.schema'
import { UsersService } from '@/modules/users/users.service'

type RequestMeta = {
  ip?: string | null
  userAgent?: string | null
}

type UserAuthRecord = {
  id: string
  name: string
  email: string
  passwordHash: string
  role: 'ADMIN' | 'MANAGER' | 'CLIENT'
  status: 'ACTIVE' | 'INACTIVE'
  isVerified: boolean
  accountId: string | null
  tenantId: string | null
  accountStatus: string | null
  accountDeletedAt: Date | null
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly usersService: UsersService,
    private readonly accountsService: AccountsService,
    private readonly hasherService: HasherService,
    private readonly jwtService: JwtService,
    private readonly envService: EnvService,
    private readonly logger: LoggerService,
    private readonly tenancyService: TenancyService,
    private readonly tokensService: TokensService,
    private readonly mailerService: MailerService,
  ) {}

  async signIn(input: SignInInput, meta?: RequestMeta) {
    const user = await this.findUserByEmailInCurrentScope(input.email)

    if (!user) {
      throw new AppHttpException(401, {
        code: 'INVALID_CREDENTIALS',
        message: 'E-mail ou senha inválidos.',
      })
    }

    const passwordMatches = await this.hasherService.compare(
      input.password,
      user.passwordHash,
    )

    if (!passwordMatches) {
      throw new AppHttpException(401, {
        code: 'INVALID_CREDENTIALS',
        message: 'E-mail ou senha inválidos.',
      })
    }

    if (user.status !== 'ACTIVE') {
      throw new AppHttpException(403, {
        code: 'INACTIVE_USER',
        message: 'Usuário inativo.',
      })
    }

    if (!user.isVerified) {
      throw new AppHttpException(403, {
        code: 'EMAIL_NOT_VERIFIED',
        message: 'E-mail não verificado.',
      })
    }

    if (user.tenantId) {
      if (!user.accountId || !user.accountStatus || user.accountDeletedAt) {
        throw new AppHttpException(403, {
          code: 'ACCOUNT_NOT_AVAILABLE',
          message: 'Conta do usuário não está disponível para acesso.',
        })
      }

      if (user.accountStatus !== 'ACTIVE') {
        throw new AppHttpException(403, {
          code: 'ACCOUNT_NOT_ACTIVE',
          message: 'Conta inativa para autenticação.',
          details: { status: user.accountStatus },
        })
      }
    }

    const authUser = this.toAuthUser(user)

    try {
      const payload: UserPayload = {
        sub: user.id,
        scope: authUser.scope,
        ...(authUser.tenantId ? { tenantId: authUser.tenantId } : {}),
        roles: authUser.roles,
        permissions: authUser.permissions,
      }

      const expiresIn = this.envService.get('AUTH_ACCESS_TOKEN_EXPIRES_IN')
      const accessToken = await this.jwtService.signAsync(payload, {
        expiresIn: this.resolveAccessTokenTtlSeconds(expiresIn),
      })

      await this.prismaService.session.create({
        data: {
          tokenHash: this.hash(accessToken),
          userId: user.id,
          tenantId: user.tenantId,
          userAgent: meta?.userAgent,
          ipAddress: meta?.ip,
          lastSeenAt: new Date(),
        },
        select: { id: true },
      })

      this.logger.log('AuthService.signIn success', {
        userId: user.id,
        scope: authUser.scope,
        tenantId: user.tenantId,
      })

      return {
        accessToken,
        tokenType: 'Bearer',
        expiresIn,
      }
    } catch (error) {
      this.logger.error(error, {
        context: 'AuthService.signIn',
        email: input.email,
        tenantId: user.tenantId,
        scope: authUser.scope,
      })
      throw new AppHttpException(500, {
        code: 'SIGN_IN_FAILED',
        message: 'Não foi possível realizar o login.',
      })
    }
  }

  async signUp(input: SignUpInput, meta?: RequestMeta) {
    const ctx = this.tenancyService.getContext()

    if (ctx.isPlatform || !ctx.tenantId) {
      throw new AppHttpException(403, {
        code: 'SIGN_UP_TENANT_ONLY',
        message: 'Cadastro disponível apenas em subdomínio de tenant.',
      })
    }

    const existingUser = await this.prismaService.user.findFirst({
      where: {
        email: input.email,
        deletedAt: null,
      },
      select: { id: true },
    })

    if (existingUser) {
      throw new AppHttpException(409, {
        code: 'USER_EMAIL_ALREADY_IN_USE',
        message: 'Já existe usuário com o e-mail informado.',
      })
    }

    const accountNumber = await this.generateUniqueAccountNumber(ctx.tenantId)

    const account = await this.accountsService.create(
      createAccountSchema.parse({
        name: input.accountName ?? input.name,
        document: input.document,
        personType: input.personType,
        accountNumber,
        contactEmail: input.email,
        phoneNumber: input.phoneNumber,
      }),
    )

    const user = await this.usersService.create(
      createUserSchema.parse({
        name: input.name,
        email: input.email,
        password: input.password,
        role: 'CLIENT',
        status: 'ACTIVE',
        isVerified: false,
        accountId: account.id,
      }),
    )

    const verifyToken = await this.tokensService.issue({
      type: TokenType.EMAIL_VERIFICATION,
      userId: user.id,
      tenantId: user.tenantId,
      ttlMinutes: this.envService.get('AUTH_VERIFY_EMAIL_TOKEN_TTL_MINUTES'),
      payload: { email: user.email },
      createdIp: meta?.ip,
      createdUserAgent: meta?.userAgent,
    })

    await this.sendVerifyEmail(user.email, verifyToken.rawToken)

    return {
      message: 'Cadastro realizado com sucesso.',
      user: this.toAuthUser({
        ...user,
        passwordHash: '',
        accountStatus: null,
        accountDeletedAt: null,
      }),
    }
  }

  async forgotPassword(input: ForgotPasswordInput, meta?: RequestMeta) {
    const user = await this.findUserByEmailInCurrentScope(input.email)

    if (user) {
      await this.tokensService.revokeByTypeAndUser(
        TokenType.PASSWORD_RESET,
        user.id,
      )

      const resetToken = await this.tokensService.issue({
        type: TokenType.PASSWORD_RESET,
        userId: user.id,
        tenantId: user.tenantId,
        ttlMinutes: this.envService.get(
          'AUTH_RESET_PASSWORD_TOKEN_TTL_MINUTES',
        ),
        payload: { email: user.email },
        createdIp: meta?.ip,
        createdUserAgent: meta?.userAgent,
      })

      await this.mailerService.send({
        to: user.email,
        subject: 'Recuperação de senha - IRUS Bank',
        text: `Seu token para redefinição de senha: ${resetToken.rawToken}`,
        html: `<p>Seu token para redefinição de senha:</p><p><strong>${resetToken.rawToken}</strong></p>`,
        tags: {
          flow: 'forgot-password',
        },
      })
    }

    return {
      message:
        'Se existir uma conta com este e-mail, enviamos as instruções de recuperação.',
    }
  }

  async resetPassword(input: ResetPasswordInput) {
    const token = await this.tokensService.consume(
      TokenType.PASSWORD_RESET,
      input.token,
    )

    const passwordHash = await this.hasherService.hash(input.newPassword)

    await this.prismaService.user.update({
      where: { id: token.userId },
      data: {
        passwordHash,
      },
      select: { id: true },
    })

    await this.prismaService.session.updateMany({
      where: {
        userId: token.userId,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
    })

    return {
      message: 'Senha redefinida com sucesso.',
    }
  }

  async changePassword(actor: UserPayload, input: ChangePasswordInput) {
    const user = await this.prismaService.user.findUnique({
      where: { id: actor.sub },
      select: {
        id: true,
        passwordHash: true,
      },
    })

    if (!user) {
      throw new AppHttpException(404, {
        code: 'USER_NOT_FOUND',
        message: 'Usuário não encontrado.',
      })
    }

    const currentPasswordMatches = await this.hasherService.compare(
      input.currentPassword,
      user.passwordHash,
    )

    if (!currentPasswordMatches) {
      throw new AppHttpException(400, {
        code: 'INVALID_CURRENT_PASSWORD',
        message: 'Senha atual inválida.',
      })
    }

    const passwordHash = await this.hasherService.hash(input.newPassword)

    await this.prismaService.user.update({
      where: { id: actor.sub },
      data: {
        passwordHash,
      },
      select: { id: true },
    })

    return {
      message: 'Senha alterada com sucesso.',
    }
  }

  async verifyEmail(input: VerifyEmailInput) {
    const token = await this.tokensService.consume(
      TokenType.EMAIL_VERIFICATION,
      input.token,
    )

    await this.prismaService.user.update({
      where: { id: token.userId },
      data: {
        isVerified: true,
      },
      select: { id: true },
    })

    await this.tokensService.revokeByTypeAndUser(
      TokenType.EMAIL_VERIFICATION,
      token.userId,
    )

    return {
      message: 'E-mail verificado com sucesso.',
    }
  }

  async resendVerifyEmail(input: ResendVerifyEmailInput, meta?: RequestMeta) {
    if (!input.email) {
      throw new AppHttpException(400, {
        code: 'EMAIL_REQUIRED',
        message: 'Informe o e-mail para reenviar a confirmação.',
      })
    }

    const user = await this.findUserByEmailInCurrentScope(input.email)

    if (!user || user.isVerified) {
      return {
        message:
          'Se existir uma conta pendente, enviamos um novo e-mail de confirmação.',
      }
    }

    await this.tokensService.revokeByTypeAndUser(
      TokenType.EMAIL_VERIFICATION,
      user.id,
    )

    const verifyToken = await this.tokensService.issue({
      type: TokenType.EMAIL_VERIFICATION,
      userId: user.id,
      tenantId: user.tenantId,
      ttlMinutes: this.envService.get('AUTH_VERIFY_EMAIL_TOKEN_TTL_MINUTES'),
      payload: { email: user.email },
      createdIp: meta?.ip,
      createdUserAgent: meta?.userAgent,
    })

    await this.sendVerifyEmail(user.email, verifyToken.rawToken)

    return {
      message:
        'Se existir uma conta pendente, enviamos um novo e-mail de confirmação.',
    }
  }

  private async findUserByEmailInCurrentScope(email: string) {
    const ctx = this.tenancyService.getContext()

    const user = await this.prismaService.user.findFirst({
      where: {
        email,
        deletedAt: null,
        ...(ctx.isPlatform
          ? {
              tenantId: null,
            }
          : {
              tenantId: ctx.tenantId,
            }),
      },
      select: {
        id: true,
        name: true,
        email: true,
        passwordHash: true,
        role: true,
        status: true,
        isVerified: true,
        accountId: true,
        tenantId: true,
        account: {
          select: {
            status: true,
            deletedAt: true,
          },
        },
      },
    })

    if (!user) {
      return null
    }

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      passwordHash: user.passwordHash,
      role: user.role,
      status: user.status,
      isVerified: user.isVerified,
      accountId: user.accountId,
      tenantId: user.tenantId,
      accountStatus: user.account?.status ?? null,
      accountDeletedAt: user.account?.deletedAt ?? null,
    }
  }

  private toAuthUser(
    user: Omit<UserAuthRecord, 'passwordHash'> | UserAuthRecord,
  ) {
    const scope: 'platform' | 'tenant' = user.tenantId ? 'tenant' : 'platform'
    const roles = [user.role]

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
      isVerified: user.isVerified,
      accountId: user.accountId,
      tenantId: user.tenantId,
      scope,
      roles,
      permissions: this.resolvePermissions(scope, user.role),
    }
  }

  private resolvePermissions(scope: 'platform' | 'tenant', role: string) {
    const common = [
      'auth:me',
      'profile:read',
      'auth:change-password',
      'sessions:read',
      'sessions:revoke',
    ]

    if (scope === 'platform' && role === 'ADMIN') {
      return [
        ...common,
        'tenants:create',
        'tenants:read',
        'tenants:update',
        'tenants:delete',
        'users:create',
        'users:read',
        'users:update',
        'users:delete',
        'accounts:create',
        'accounts:read',
        'accounts:update',
        'accounts:delete',
        'accounts:approve',
        'charges:create',
        'charges:read',
        'pix-keys:create',
        'pix-keys:read',
        'pix-keys:delete',
        'movements:read',
        'boletos:create',
        'boletos:read',
        'boletos:pay',
        'simulator:read',
        'settings:update',
        'fees:read',
        'fees:manage',
        'fees:global-manage',
        'fees:approve',
        'comissions:read',
        'comissions:manage',
        'comissions:global-manage',
        'comissions:approve',
        'manager-codes:create',
        'manager-codes:read',
        'manager-codes:revoke',
        'managers:create',
        'managers:read',
        'managers:update',
        'managers:block',
        'managers:unblock',
      ]
    }

    if (scope === 'tenant' && role === 'ADMIN') {
      return [
        ...common,
        'users:create',
        'users:read',
        'accounts:create',
        'accounts:read',
        'accounts:approve',
        'charges:create',
        'charges:read',
        'pix-keys:create',
        'pix-keys:read',
        'pix-keys:delete',
        'movements:read',
        'boletos:create',
        'boletos:read',
        'boletos:pay',
        'simulator:read',
        'settings:update',
        'fees:read',
        'fees:manage',
        'comissions:read',
        'comissions:manage',
        'manager-codes:create',
        'manager-codes:read',
        'manager-codes:revoke',
        'managers:create',
        'managers:read',
        'managers:update',
        'managers:block',
        'managers:unblock',
      ]
    }

    if (scope === 'tenant' && role === 'MANAGER') {
      return [
        ...common,
        'accounts:create',
        'accounts:read',
        'charges:create',
        'charges:read',
        'pix-keys:create',
        'pix-keys:read',
        'pix-keys:delete',
        'movements:read',
        'boletos:create',
        'boletos:read',
        'boletos:pay',
        'simulator:read',
        'fees:read',
        'fees:manage',
        'comissions:read',
        'comissions:manage',
        'manager-codes:create',
        'manager-codes:read',
        'manager-codes:revoke',
      ]
    }

    if (scope === 'tenant' && role === 'CLIENT') {
      return [
        ...common,
        'movements:read',
        'boletos:create',
        'boletos:read',
        'boletos:pay',
        'simulator:read',
      ]
    }

    return common
  }

  private async generateUniqueAccountNumber(tenantId: string) {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const candidate = `${randomInt(10000000, 99999999)}`

      const exists = await this.prismaService.account.findFirst({
        where: {
          tenantId,
          accountNumber: candidate,
          deletedAt: null,
        },
        select: { id: true },
      })

      if (!exists) {
        return candidate
      }
    }

    throw new AppHttpException(500, {
      code: 'ACCOUNT_NUMBER_GENERATION_FAILED',
      message: 'Não foi possível gerar número de conta único.',
    })
  }

  private async sendVerifyEmail(email: string, token: string) {
    await this.mailerService.send({
      to: email,
      subject: 'Verificação de e-mail - IRUS Bank',
      text: `Seu token de verificação de e-mail: ${token}`,
      html: `<p>Seu token de verificação de e-mail:</p><p><strong>${token}</strong></p>`,
      tags: {
        flow: 'verify-email',
      },
    })
  }

  private hash(value: string) {
    return createHash('sha256').update(value).digest('hex')
  }

  private resolveAccessTokenTtlSeconds(raw: string) {
    const trimmed = raw.trim().toLowerCase()

    if (/^\\d+$/.test(trimmed)) {
      return Number(trimmed)
    }

    const match = trimmed.match(/^(\\d+)([smhd])$/)

    if (!match) {
      return 900
    }

    const value = Number(match[1])
    const unit = match[2]

    if (unit === 's') return value
    if (unit === 'm') return value * 60
    if (unit === 'h') return value * 3600
    return value * 86400
  }
}
