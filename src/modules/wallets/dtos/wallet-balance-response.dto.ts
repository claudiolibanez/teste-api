import { createZodDto } from 'nestjs-zod'

import { walletBalanceResponseSchema } from '@/modules/wallets/schemas/wallets.schema'

export class WalletBalanceResponseDto extends createZodDto(
  walletBalanceResponseSchema,
) {}
