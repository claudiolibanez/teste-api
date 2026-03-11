import { beforeEach, describe, expect, it, vi } from 'vitest'

import { AppHttpException } from '@/common/errors/app-http.exception'
import { AccountsService } from '@/modules/accounts/accounts.service'
import type { AccountsPaginationQuery } from '@/modules/accounts/schemas/accounts.schema'

describe('AccountsService', () => {
  let service: AccountsService

  const prismaService = {
    account: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      update: vi.fn(),
    },
    $transaction: vi.fn(),
  }

  const tenancyService = {
    getTenantId: vi.fn(),
    getContext: vi.fn(),
  }

  const envService = {
    get: vi.fn().mockReturnValue(60),
  }

  const cacheService = {
    getJson: vi.fn(),
    setJson: vi.fn().mockResolvedValue(undefined),
    deleteByPrefix: vi.fn().mockResolvedValue(undefined),
  }

  const messageBrokerService = {
    publish: vi.fn().mockResolvedValue(undefined),
  }

  const logger = {
    warn: vi.fn(),
    log: vi.fn(),
    debug: vi.fn(),
  }

  const tenantActor = {
    scope: 'tenant' as const,
    tenantId: 'tenant-1',
    roles: ['ADMIN'],
    sub: 'user-1',
  }

  const platformActor = {
    scope: 'platform' as const,
    roles: ['ADMIN'],
    sub: 'platform-user-1',
  }

  const baseQuery: AccountsPaginationQuery = {
    page: 1,
    limit: 20,
  }

  beforeEach(() => {
    vi.clearAllMocks()

    service = new AccountsService(
      prismaService as never,
      tenancyService as never,
      envService as never,
      cacheService as never,
      messageBrokerService as never,
      logger as never,
    )

    tenancyService.getContext.mockReturnValue({ isPlatform: false })
    tenancyService.getTenantId.mockReturnValue('tenant-ctx-1')
  })

  describe('findAll', () => {
    it('should be able to list accounts from cache without querying prisma', async () => {
      cacheService.getJson.mockResolvedValueOnce({
        accounts: [{ id: 'account-1' }],
        total: 1,
      })

      const result = await service.findAll(baseQuery, platformActor)

      expect(result).toEqual({
        accounts: [{ id: 'account-1' }],
        total: 1,
      })
      expect(prismaService.$transaction).not.toHaveBeenCalled()
    })

    it('should be able to list accounts from prisma and cache result', async () => {
      cacheService.getJson.mockResolvedValueOnce(null)
      prismaService.$transaction.mockResolvedValueOnce([
        2,
        [{ id: 'account-1' }, { id: 'account-2' }],
      ])

      const result = await service.findAll(baseQuery, tenantActor)

      expect(result).toEqual({
        accounts: [{ id: 'account-1' }, { id: 'account-2' }],
        total: 2,
      })
      expect(prismaService.$transaction).toHaveBeenCalledOnce()
      expect(cacheService.setJson).toHaveBeenCalledWith(
        expect.stringContaining('accounts:list:tenant:tenant-1'),
        {
          accounts: [{ id: 'account-1' }, { id: 'account-2' }],
          total: 2,
        },
        60,
      )
    })
  })

  describe('findById', () => {
    it('should be able to return account from cache', async () => {
      cacheService.getJson.mockResolvedValueOnce({ id: 'account-1' })

      const result = await service.findById('account-1', tenantActor)

      expect(result).toEqual({ id: 'account-1' })
      expect(prismaService.account.findFirst).not.toHaveBeenCalled()
    })

    it('should throw ACCOUNT_NOT_FOUND when account does not exist', async () => {
      cacheService.getJson.mockResolvedValueOnce(null)
      prismaService.account.findFirst.mockResolvedValueOnce(null)

      const action = service.findById('account-404', tenantActor)

      await expect(action).rejects.toBeInstanceOf(AppHttpException)
      await expect(action).rejects.toMatchObject({ status: 404 })
    })
  })

  describe('partnership flow', () => {
    it('should be able to activate partnership using dedicated action', async () => {
      prismaService.account.findFirst.mockResolvedValueOnce({
        id: 'account-1',
        tenantId: 'tenant-1',
        accountNumber: '1234',
      })

      prismaService.account.update.mockResolvedValueOnce({
        id: 'account-1',
        tenantId: 'tenant-1',
        accountNumber: '1234',
        status: 'ACTIVE',
        onboardingStatus: 'APPROVED',
        kind: 'PARTNER',
      })

      const result = await service.assignPartnership('account-1', tenantActor)

      expect(result.kind).toBe('PARTNER')
      expect(prismaService.account.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'account-1' },
          data: expect.objectContaining({ kind: 'PARTNER' }),
        }),
      )
      expect(messageBrokerService.publish).toHaveBeenCalledWith(
        'accounts.updated',
        expect.objectContaining({ id: 'account-1', kind: 'PARTNER' }),
      )
    })

    it('should be able to remove partnership using dedicated action', async () => {
      prismaService.account.findFirst.mockResolvedValueOnce({
        id: 'account-2',
        tenantId: 'tenant-1',
        accountNumber: '5678',
      })

      prismaService.account.update.mockResolvedValueOnce({
        id: 'account-2',
        tenantId: 'tenant-1',
        accountNumber: '5678',
        status: 'ACTIVE',
        onboardingStatus: 'APPROVED',
        kind: 'STANDARD',
      })

      const result = await service.removePartnership('account-2', tenantActor)

      expect(result.kind).toBe('STANDARD')
      expect(prismaService.account.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'account-2' },
          data: expect.objectContaining({ kind: 'STANDARD' }),
        }),
      )
    })
  })

  describe('approve flow', () => {
    it('should be able to approve on tenant scope first stage', async () => {
      prismaService.account.findFirst.mockResolvedValueOnce({
        id: 'account-3',
        tenantId: 'tenant-1',
        status: 'INACTIVE',
        onboardingStatus: 'PENDING_APPROVAL',
      })

      prismaService.account.update.mockResolvedValueOnce({
        id: 'account-3',
        tenantId: 'tenant-1',
        status: 'SUSPENDED',
        onboardingStatus: 'PENDING_APPROVAL',
      })

      const result = await service.approve('account-3', tenantActor)

      expect(result).toMatchObject({
        id: 'account-3',
        status: 'SUSPENDED',
        onboardingStatus: 'PENDING_APPROVAL',
      })
      expect(messageBrokerService.publish).toHaveBeenCalledWith(
        'accounts.approval.tenant-approved',
        expect.objectContaining({
          id: 'account-3',
          approvedByScope: 'tenant',
        }),
      )
    })

    it('should be able to approve on platform scope second stage', async () => {
      prismaService.account.findFirst.mockResolvedValueOnce({
        id: 'account-4',
        tenantId: 'tenant-1',
        status: 'SUSPENDED',
        onboardingStatus: 'PENDING_APPROVAL',
      })

      prismaService.account.update.mockResolvedValueOnce({
        id: 'account-4',
        tenantId: 'tenant-1',
        status: 'ACTIVE',
        onboardingStatus: 'APPROVED',
      })

      const result = await service.approve('account-4', platformActor)

      expect(result).toMatchObject({
        id: 'account-4',
        status: 'ACTIVE',
        onboardingStatus: 'APPROVED',
      })
      expect(messageBrokerService.publish).toHaveBeenCalledWith(
        'accounts.approval.platform-approved',
        expect.objectContaining({
          id: 'account-4',
          approvedByScope: 'platform',
        }),
      )
    })
  })

  describe('reject flow', () => {
    it('should be able to reject account before final approval', async () => {
      prismaService.account.findFirst.mockResolvedValueOnce({
        id: 'account-5',
        tenantId: 'tenant-1',
        status: 'SUSPENDED',
        onboardingStatus: 'PENDING_APPROVAL',
      })

      prismaService.account.update.mockResolvedValueOnce({
        id: 'account-5',
        tenantId: 'tenant-1',
        status: 'INACTIVE',
        onboardingStatus: 'REJECTED',
      })

      const result = await service.reject(
        'account-5',
        { reason: 'Dados inconsistentes' },
        tenantActor,
      )

      expect(result).toMatchObject({
        id: 'account-5',
        status: 'INACTIVE',
        onboardingStatus: 'REJECTED',
      })
      expect(messageBrokerService.publish).toHaveBeenCalledWith(
        'accounts.approval.rejected',
        expect.objectContaining({
          id: 'account-5',
          reason: 'Dados inconsistentes',
        }),
      )
    })
  })

  describe('block flow', () => {
    it('should throw ACCOUNT_NOT_FOUND when account does not exist', async () => {
      prismaService.account.findFirst.mockResolvedValueOnce(null)

      const action = service.block('account-404', tenantActor)

      await expect(action).rejects.toBeInstanceOf(AppHttpException)
      await expect(action).rejects.toMatchObject({ status: 404 })
      expect(prismaService.account.update).not.toHaveBeenCalled()
    })

    it('should be able to block an active account', async () => {
      prismaService.account.findFirst.mockResolvedValueOnce({
        id: 'account-6',
        tenantId: 'tenant-1',
        status: 'ACTIVE',
        onboardingStatus: 'APPROVED',
      })

      prismaService.account.update.mockResolvedValueOnce({
        id: 'account-6',
        tenantId: 'tenant-1',
        accountNumber: '9999',
        status: 'BLOCKED',
        onboardingStatus: 'APPROVED',
        kind: 'STANDARD',
      })

      const result = await service.block('account-6', tenantActor)

      expect(result).toMatchObject({
        id: 'account-6',
        status: 'BLOCKED',
      })
      expect(prismaService.account.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'account-6' },
          data: { status: 'BLOCKED' },
        }),
      )
      expect(messageBrokerService.publish).toHaveBeenCalledWith(
        'accounts.updated',
        expect.objectContaining({
          id: 'account-6',
          status: 'BLOCKED',
        }),
      )
    })

    it('should throw ACCOUNT_NOT_BLOCKABLE when account is not active', async () => {
      prismaService.account.findFirst.mockResolvedValueOnce({
        id: 'account-7',
        tenantId: 'tenant-1',
        status: 'INACTIVE',
        onboardingStatus: 'PENDING_APPROVAL',
      })

      const action = service.block('account-7', tenantActor)

      await expect(action).rejects.toBeInstanceOf(AppHttpException)
      await expect(action).rejects.toMatchObject({ status: 409 })
      expect(prismaService.account.update).not.toHaveBeenCalled()
    })
  })
})
