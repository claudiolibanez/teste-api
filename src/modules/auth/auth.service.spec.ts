import { JwtService } from '@nestjs/jwt'
import { Test } from '@nestjs/testing'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { AccountsService } from '@/modules/accounts/accounts.service'
import { AuthService } from '@/modules/auth/auth.service'
import { EnvService } from '@/modules/env/env.service'
import { HasherService } from '@/modules/hasher/hasher.service'
import { LoggerService } from '@/modules/logger/logger.service'
import { MailerService } from '@/modules/mailer/mailer.service'
import { PrismaService } from '@/modules/prisma/prisma.service'
import { TenancyService } from '@/modules/tenancy/tenancy.service'
import { TokensService } from '@/modules/tokens/tokens.service'
import { UsersService } from '@/modules/users/users.service'

describe('AuthService signIn permissions', () => {
  let service: AuthService

  const prismaService = {
    user: {
      findFirst: vi.fn(),
    },
    session: {
      create: vi.fn(),
    },
  }

  const usersService = {
    create: vi.fn(),
  }

  const accountsService = {
    create: vi.fn(),
  }

  const hasherService = {
    compare: vi.fn(),
    hash: vi.fn(),
  }

  const jwtService = {
    signAsync: vi.fn(),
  }

  const envService = {
    get: vi.fn(),
  }

  const logger = {
    log: vi.fn(),
    error: vi.fn(),
    warn: vi.fn(),
    debug: vi.fn(),
  }

  const tenancyService = {
    getContext: vi.fn(),
  }

  const tokensService = {
    issue: vi.fn(),
    consume: vi.fn(),
    revokeByTypeAndUser: vi.fn(),
  }

  const mailerService = {
    send: vi.fn(),
  }

  const makeUser = (
    role: 'ADMIN' | 'MANAGER' | 'CLIENT',
    tenantId: string | null,
  ) => ({
    id: '11111111-1111-4111-8111-111111111111',
    name: 'Auth User',
    email: 'auth@example.com',
    passwordHash: 'hash',
    role,
    status: 'ACTIVE',
    isVerified: true,
    accountId: tenantId ? '22222222-2222-4222-8222-222222222222' : null,
    tenantId,
    account: tenantId
      ? {
          status: 'ACTIVE',
          deletedAt: null,
        }
      : null,
  })

  beforeEach(async () => {
    vi.clearAllMocks()

    envService.get.mockReturnValue('15m')
    hasherService.compare.mockResolvedValue(true)
    jwtService.signAsync.mockResolvedValue('access-token')
    prismaService.session.create.mockResolvedValue({ id: 'session-1' })

    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prismaService },
        { provide: UsersService, useValue: usersService },
        { provide: AccountsService, useValue: accountsService },
        { provide: HasherService, useValue: hasherService },
        { provide: JwtService, useValue: jwtService },
        { provide: EnvService, useValue: envService },
        { provide: LoggerService, useValue: logger },
        { provide: TenancyService, useValue: tenancyService },
        { provide: TokensService, useValue: tokensService },
        { provide: MailerService, useValue: mailerService },
      ],
    }).compile()

    service = moduleRef.get(AuthService)
  })

  it('includes managers permissions for platform admin', async () => {
    tenancyService.getContext.mockReturnValue({
      isPlatform: true,
      tenantId: null,
    })
    prismaService.user.findFirst.mockResolvedValue(makeUser('ADMIN', null))

    await service.signIn({ email: 'auth@example.com', password: 'secret123' })

    expect(jwtService.signAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        scope: 'platform',
        permissions: expect.arrayContaining([
          'managers:create',
          'managers:read',
          'managers:update',
          'managers:block',
          'managers:unblock',
        ]),
      }),
      expect.objectContaining({ expiresIn: 900 }),
    )
  })

  it('includes settings:update for tenant admin', async () => {
    tenancyService.getContext.mockReturnValue({
      isPlatform: false,
      tenantId: '33333333-3333-4333-8333-333333333333',
    })
    prismaService.user.findFirst.mockResolvedValue(
      makeUser('ADMIN', '33333333-3333-4333-8333-333333333333'),
    )

    await service.signIn({ email: 'auth@example.com', password: 'secret123' })

    expect(jwtService.signAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        scope: 'tenant',
        permissions: expect.arrayContaining(['settings:update']),
      }),
      expect.anything(),
    )
  })

  it('does not include settings:update for tenant manager', async () => {
    tenancyService.getContext.mockReturnValue({
      isPlatform: false,
      tenantId: '33333333-3333-4333-8333-333333333333',
    })
    prismaService.user.findFirst.mockResolvedValue(
      makeUser('MANAGER', '33333333-3333-4333-8333-333333333333'),
    )

    await service.signIn({ email: 'auth@example.com', password: 'secret123' })

    expect(jwtService.signAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        permissions: expect.not.arrayContaining(['settings:update']),
      }),
      expect.anything(),
    )
  })

  it('includes movements permission for tenant client', async () => {
    tenancyService.getContext.mockReturnValue({
      isPlatform: false,
      tenantId: '33333333-3333-4333-8333-333333333333',
    })
    prismaService.user.findFirst.mockResolvedValue(
      makeUser('CLIENT', '33333333-3333-4333-8333-333333333333'),
    )

    await service.signIn({ email: 'auth@example.com', password: 'secret123' })

    expect(jwtService.signAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        permissions: expect.arrayContaining(['movements:read']),
      }),
      expect.anything(),
    )
  })
})
