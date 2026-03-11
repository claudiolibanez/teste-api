import { Injectable } from '@nestjs/common'

import { AppHttpException } from '@/common/errors/app-http.exception'
import { Prisma } from '@/generated/prisma/client'
import { LoggerService } from '@/modules/logger/logger.service'
import { PrismaService } from '@/modules/prisma/prisma.service'
import type {
  CreateTenantInput,
  TenantsPaginationQuery,
  UpdateTenantInput,
} from '@/modules/tenants/schemas/tenants.schema'

@Injectable()
export class TenantsService {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly logger: LoggerService,
  ) {}

  async create(input: CreateTenantInput) {
    const existingTenant = await this.prismaService.tenant.findUnique({
      where: { slug: input.slug },
      select: { id: true },
    })

    if (existingTenant) {
      throw new AppHttpException(409, {
        code: 'TENANT_SLUG_ALREADY_IN_USE',
        message: 'Já existe tenant com o slug informado.',
        details: { slug: input.slug },
      })
    }

    const tenant = await this.prismaService.tenant.create({
      data: {
        name: input.name,
        slug: input.slug,
        status: input.status,
      },
      select: {
        id: true,
        name: true,
        slug: true,
        status: true,
        primaryDomainId: true,
        createdAt: true,
        updatedAt: true,
        deletedAt: true,
      },
    })

    this.logger.log('TenantsService.create success', {
      tenantId: tenant.id,
      slug: tenant.slug,
    })

    return tenant
  }

  async findAll(query: TenantsPaginationQuery) {
    const { page, limit, name, slug, status } = query
    const skip = (page - 1) * limit
    const insensitiveMode: Prisma.QueryMode = 'insensitive'

    const where = {
      deletedAt: null,
      ...(name
        ? {
            name: {
              contains: name,
              mode: insensitiveMode,
            },
          }
        : {}),
      ...(slug
        ? {
            slug: {
              contains: slug.toLowerCase(),
              mode: insensitiveMode,
            },
          }
        : {}),
      ...(status ? { status } : {}),
    }

    const [total, tenants] = await this.prismaService.$transaction([
      this.prismaService.tenant.count({ where }),
      this.prismaService.tenant.findMany({
        where,
        select: {
          id: true,
          name: true,
          slug: true,
          status: true,
          primaryDomainId: true,
          createdAt: true,
          updatedAt: true,
          deletedAt: true,
        },
        orderBy: {
          createdAt: 'desc',
        },
        skip,
        take: limit,
      }),
    ])

    return { tenants, total }
  }

  async findById(id: string) {
    const tenant = await this.prismaService.tenant.findFirst({
      where: {
        id,
        deletedAt: null,
      },
      select: {
        id: true,
        name: true,
        slug: true,
        status: true,
        primaryDomainId: true,
        createdAt: true,
        updatedAt: true,
        deletedAt: true,
      },
    })

    if (!tenant) {
      throw new AppHttpException(404, {
        code: 'TENANT_NOT_FOUND',
        message: 'Tenant não encontrado.',
        details: { id },
      })
    }

    return tenant
  }

  async update(id: string, input: UpdateTenantInput) {
    const existingTenant = await this.prismaService.tenant.findFirst({
      where: {
        id,
        deletedAt: null,
      },
      select: {
        id: true,
        slug: true,
      },
    })

    if (!existingTenant) {
      throw new AppHttpException(404, {
        code: 'TENANT_NOT_FOUND',
        message: 'Tenant não encontrado.',
        details: { id },
      })
    }

    if (input.slug && input.slug !== existingTenant.slug) {
      const slugInUse = await this.prismaService.tenant.findUnique({
        where: { slug: input.slug },
        select: { id: true },
      })

      if (slugInUse) {
        throw new AppHttpException(409, {
          code: 'TENANT_SLUG_ALREADY_IN_USE',
          message: 'Já existe tenant com o slug informado.',
          details: { slug: input.slug },
        })
      }
    }

    const tenantUpdateData = {
      ...('name' in input ? { name: input.name } : {}),
      ...('slug' in input ? { slug: input.slug } : {}),
      ...('status' in input ? { status: input.status } : {}),
    }

    const tenant = await this.prismaService.tenant.update({
      where: { id },
      data: tenantUpdateData,
      select: {
        id: true,
        name: true,
        slug: true,
        status: true,
        primaryDomainId: true,
        createdAt: true,
        updatedAt: true,
        deletedAt: true,
      },
    })

    this.logger.log('TenantsService.update success', {
      tenantId: tenant.id,
      slug: tenant.slug,
    })

    return tenant
  }

  async delete(id: string) {
    const existingTenant = await this.prismaService.tenant.findFirst({
      where: {
        id,
        deletedAt: null,
      },
      select: {
        id: true,
      },
    })

    if (!existingTenant) {
      throw new AppHttpException(404, {
        code: 'TENANT_NOT_FOUND',
        message: 'Tenant não encontrado.',
        details: { id },
      })
    }

    await this.prismaService.tenant.update({
      where: { id },
      data: {
        status: 'INACTIVE',
        deletedAt: new Date(),
      },
      select: { id: true },
    })

    this.logger.log('TenantsService.delete success', { tenantId: id })
  }
}
