import { Test } from '@nestjs/testing'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { AppHttpException } from '@/common/errors/app-http.exception'
import { HasherService } from '@/modules/hasher/hasher.service'
import { LoggerService } from '@/modules/logger/logger.service'
import { ManagerCodeService } from '@/modules/manager-code/manager-code.service'
import { MessageBrokerService } from '@/modules/message-broker/message-broker.service'
import { OnboardingService } from '@/modules/onboarding/onboarding.service'
import { PrismaService } from '@/modules/prisma/prisma.service'
import { TenancyService } from '@/modules/tenancy/tenancy.service'

type TxShape = {
  address: { create: (args: object) => Promise<{ id: string }> }
  account: {
    create: (args: object) => Promise<{
      id: string
      name: string
      accountNumber: string
      tenantId: string
      personType: 'PERSON' | 'COMPANY'
    }>
  }
  user: {
    create: (args: object) => Promise<{
      id: string
      name: string
      email: string
      role: 'CLIENT'
      status: 'ACTIVE'
      isVerified: boolean
      accountId: string
      tenantId: string
    }>
  }
}

describe('OnboardingService', () => {
  let service: OnboardingService

  const prismaService = {
    user: {
      findFirst: vi.fn(),
    },
    account: {
      findFirst: vi.fn(),
    },
    $transaction: vi.fn(),
  }

  const tenancyService = {
    getTenantId: vi.fn(),
  }

  const hasherService = {
    hash: vi.fn(),
  }

  const managerCodeService = {
    validateForOnboarding: vi.fn(),
  }

  const messageBrokerService = {
    publish: vi.fn(),
  }

  const logger = {
    log: vi.fn(),
  }

  beforeEach(async () => {
    vi.clearAllMocks()

    const moduleRef = await Test.createTestingModule({
      providers: [
        OnboardingService,
        { provide: PrismaService, useValue: prismaService },
        { provide: TenancyService, useValue: tenancyService },
        { provide: HasherService, useValue: hasherService },
        { provide: ManagerCodeService, useValue: managerCodeService },
        { provide: MessageBrokerService, useValue: messageBrokerService },
        { provide: LoggerService, useValue: logger },
      ],
    }).compile()

    service = moduleRef.get(OnboardingService)
  })

  it('throws TENANT_CONTEXT_REQUIRED when tenant context is missing', async () => {
    tenancyService.getTenantId.mockReturnValue(null)

    const action = service.createClient({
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

    await expect(action).rejects.toBeInstanceOf(AppHttpException)
    await expect(action).rejects.toMatchObject({ status: 403 })
  })

  it('creates onboarding client and publishes onboarding event', async () => {
    tenancyService.getTenantId.mockReturnValue(
      '22222222-2222-4222-8222-222222222222',
    )
    prismaService.user.findFirst.mockResolvedValueOnce(null)
    prismaService.account.findFirst
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null)
    hasherService.hash.mockResolvedValueOnce('hashed-password')

    const tx: TxShape = {
      address: {
        create: vi.fn().mockResolvedValue({
          id: '33333333-3333-4333-8333-333333333333',
        }),
      },
      account: {
        create: vi.fn().mockResolvedValue({
          id: '44444444-4444-4444-8444-444444444444',
          name: 'Client Account',
          accountNumber: '12345678',
          tenantId: '22222222-2222-4222-8222-222222222222',
          personType: 'PERSON',
        }),
      },
      user: {
        create: vi.fn().mockResolvedValue({
          id: '55555555-5555-4555-8555-555555555555',
          name: 'Client Name',
          email: 'client@example.com',
          role: 'CLIENT',
          status: 'ACTIVE',
          isVerified: false,
          accountId: '44444444-4444-4444-8444-444444444444',
          tenantId: '22222222-2222-4222-8222-222222222222',
        }),
      },
    }

    prismaService.$transaction.mockImplementationOnce(
      async (
        handler: (transactionClient: TxShape) => Promise<{
          account: {
            id: string
            name: string
            accountNumber: string
            tenantId: string
            personType: 'PERSON' | 'COMPANY'
          }
          user: {
            id: string
            name: string
            email: string
            role: 'CLIENT'
            status: 'ACTIVE'
            isVerified: boolean
            accountId: string
            tenantId: string
          }
          managerCodeId: string | null
        }>,
      ) => handler(tx),
    )

    const result = await service.createClient({
      personType: 'PERSON',
      name: 'Client Name',
      accountName: 'Client Account',
      document: '12345678901',
      email: 'client@example.com',
      password: 'StrongPass#123',
      phoneNumber: '11999999999',
      address: {
        postalCode: '01310-100',
        street: 'Avenida Paulista',
        number: '1000',
        neighborhood: 'Bela Vista',
        city: 'Sao Paulo',
        state: 'SP',
      },
    })

    expect(result.message).toBe('Onboarding realizado com sucesso.')
    expect(result.account.id).toBe('44444444-4444-4444-8444-444444444444')
    expect(result.user.id).toBe('55555555-5555-4555-8555-555555555555')
    expect(messageBrokerService.publish).toHaveBeenCalledWith(
      'onboarding.client.created',
      expect.objectContaining({
        tenantId: '22222222-2222-4222-8222-222222222222',
        accountId: '44444444-4444-4444-8444-444444444444',
      }),
    )
  })
})
