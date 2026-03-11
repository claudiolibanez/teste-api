import { Test } from '@nestjs/testing'
import { describe, expect, it } from 'vitest'

import { ChargesController } from '@/modules/charges/charges.controller'
import { ChargesModule } from '@/modules/charges/charges.module'
import { ChargesService } from '@/modules/charges/charges.service'
import { PixKeysController } from '@/modules/pix-keys/pix-keys.controller'
import { PixKeysModule } from '@/modules/pix-keys/pix-keys.module'
import { PixKeysService } from '@/modules/pix-keys/pix-keys.service'
import { PrismaService } from '@/modules/prisma/prisma.service'
import { TenancyService } from '@/modules/tenancy/tenancy.service'

describe('Charges and PixKeys modules wiring', () => {
  it('should register controllers and services when importing feature modules', async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [ChargesModule, PixKeysModule],
    })
      .overrideProvider(PrismaService)
      .useValue({})
      .overrideProvider(TenancyService)
      .useValue({})
      .compile()

    expect(moduleRef.get(ChargesController)).toBeDefined()
    expect(moduleRef.get(ChargesService)).toBeDefined()
    expect(moduleRef.get(PixKeysController)).toBeDefined()
    expect(moduleRef.get(PixKeysService)).toBeDefined()
  })
})
