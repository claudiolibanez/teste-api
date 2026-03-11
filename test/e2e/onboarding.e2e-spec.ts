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

import { OnboardingController } from '@/modules/onboarding/onboarding.controller'
import { OnboardingService } from '@/modules/onboarding/onboarding.service'

describe('Onboarding e2e', () => {
  let app: INestApplication
  let httpServer: ReturnType<INestApplication['getHttpServer']>

  const onboardingService = {
    createClient: vi.fn(),
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [OnboardingController],
      providers: [
        { provide: OnboardingService, useValue: onboardingService },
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

  it('should create onboarding client via POST /onboarding/clients', async () => {
    onboardingService.createClient.mockResolvedValueOnce({
      message: 'Onboarding realizado com sucesso.',
      account: {
        id: '44444444-4444-4444-8444-444444444444',
        name: 'Client Account',
      },
      user: {
        id: '55555555-5555-4555-8555-555555555555',
        email: 'client@example.com',
      },
    })

    const response = await request(httpServer)
      .post('/onboarding/clients')
      .send({
        personType: 'PERSON',
        name: 'Client Name',
        document: '12345678901',
        email: 'client@example.com',
        password: 'StrongPass#123',
        address: {
          postalCode: '01310-100',
          street: 'Avenida Paulista',
          number: '1000',
          neighborhood: 'Bela Vista',
          city: 'Sao Paulo',
          state: 'SP',
        },
      })
      .expect(201)

    expect(response.body.message).toBe('Onboarding realizado com sucesso.')
    expect(onboardingService.createClient).toHaveBeenCalledOnce()
  })

  it('should return 400 for COMPANY onboarding without partners', async () => {
    const response = await request(httpServer)
      .post('/onboarding/clients')
      .send({
        personType: 'COMPANY',
        name: 'Company Name',
        document: '12345678000199',
        email: 'company@example.com',
        password: 'StrongPass#123',
        address: {
          postalCode: '01310-100',
          street: 'Avenida Paulista',
          number: '1000',
          neighborhood: 'Bela Vista',
          city: 'Sao Paulo',
          state: 'SP',
        },
      })
      .expect(400)

    expect(response.body.code).toBe('VALIDATION_ERROR')
    expect(onboardingService.createClient).not.toHaveBeenCalled()
  })
})
