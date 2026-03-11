import { createZodDto } from 'nestjs-zod'

import { walletAccountParamsSchema } from '@/modules/wallets/schemas/wallets.schema'

export class WalletAccountParamsDto extends createZodDto(
  walletAccountParamsSchema,
) {}
