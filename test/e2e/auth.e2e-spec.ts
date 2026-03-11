import type { INestApplication } from '@nestjs/common'
import { APP_PIPE } from '@nestjs/core'
import { Test } from '@nestjs/testing'
import { ZodValidationPipe } from 'nestjs-zod'
import request from 'supertest'
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'

import { AuthController } from '@/modules/auth/auth.controller'
import { AuthService } from '@/modules/auth/auth.service'

describe('Auth e2e', () => {
  let app: INestApplication
  let httpServer: ReturnType<INestApplication['getHttpServer']>

  const authService = {
    signIn: vi.fn(),
    verifyEmail: vi.fn(),
    signUp: vi.fn(),
    forgotPassword: vi.fn(),
    resetPassword: vi.fn(),
    changePassword: vi.fn(),
    resendVerifyEmail: vi.fn(),
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        { provide: AuthService, useValue: authService },
        { provide: APP_PIPE, useClass: ZodValidationPipe },
      ],
    }).compile()

    app = moduleRef.createNestApplication()
    await app.init()
    httpServer = app.getHttpServer()
  })

  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterAll(async () => {
    await app.close()
  })

  it('should be able to sign in via POST /auth/sign-in', async () => {
    authService.signIn.mockResolvedValueOnce({
      accessToken: 'access-token',
      tokenType: 'Bearer',
      expiresIn: '15m',
    })

    const response = await request(httpServer)
      .post('/auth/sign-in')
      .set('user-agent', 'vitest-agent')
      .send({
        email: 'auth@example.com',
        password: 'secret123',
      })
      .expect(201)

    expect(response.body.accessToken).toBe('access-token')
    expect(response.body.tokenType).toBe('Bearer')
    expect(authService.signIn).toHaveBeenCalledWith(
      {
        email: 'auth@example.com',
        password: 'secret123',
      },
      expect.objectContaining({
        userAgent: 'vitest-agent',
      }),
    )
  })

  it('should be able to confirm email via GET /auth/confirm-email', async () => {
    authService.verifyEmail.mockResolvedValueOnce({
      message: 'E-mail verificado com sucesso.',
    })

    const response = await request(httpServer)
      .get('/auth/confirm-email')
      .query({ token: 'verify-token' })
      .expect(200)

    expect(response.body.message).toBe('E-mail verificado com sucesso.')
    expect(authService.verifyEmail).toHaveBeenCalledWith({
      token: 'verify-token',
    })
  })

  it('should return 400 on invalid sign-in payload', async () => {
    const response = await request(httpServer)
      .post('/auth/sign-in')
      .send({ email: 'invalid-email' })
      .expect(400)

    expect(response.body.code).toBe('VALIDATION_ERROR')
    expect(authService.signIn).not.toHaveBeenCalled()
  })
})
