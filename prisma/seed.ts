import 'dotenv/config'

import { PrismaPg } from '@prisma/adapter-pg'
import bcrypt from 'bcryptjs'

import { PrismaClient } from '../src/generated/prisma/client'

const databaseUrl = process.env.DATABASE_URL

if (!databaseUrl) {
  throw new Error('DATABASE_URL is required to run seed')
}

const adapter = new PrismaPg({
  connectionString: databaseUrl,
})

const prisma = new PrismaClient({ adapter })

type CreateUserInput = {
  name: string
  email: string
  password: string
  role: 'ADMIN' | 'MANAGER' | 'CLIENT'
  status: 'ACTIVE' | 'INACTIVE'
  isVerified: boolean
  tenantId?: string | null
  accountId?: string | null
}

async function createUser(input: CreateUserInput) {
  const passwordHash = await bcrypt.hash(input.password, 10)

  return prisma.user.upsert({
    where: {
      email: input.email,
    },
    create: {
      name: input.name,
      email: input.email,
      passwordHash,
      role: input.role,
      status: input.status,
      isVerified: input.isVerified,
      tenantId: input.tenantId ?? null,
      accountId: input.accountId ?? null,
    },
    update: {
      name: input.name,
      passwordHash,
      role: input.role,
      status: input.status,
      isVerified: input.isVerified,
      tenantId: input.tenantId ?? null,
      accountId: input.accountId ?? null,
      deletedAt: null,
    },
    select: {
      id: true,
      email: true,
      role: true,
      status: true,
      isVerified: true,
      tenantId: true,
    },
  })
}

async function createAdminUser() {
  return createUser({
    name: 'Platform Admin',
    email: 'admin@example.com',
    password: 'Teste123@',
    role: 'ADMIN',
    status: 'ACTIVE',
    isVerified: true,
    tenantId: null,
    accountId: null,
  })
}

async function main() {
  const admin = await createAdminUser()

  console.log('Seeded platform admin user:', admin)
}

void main()
  .catch((error) => {
    console.error('Seed failed:', error)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
