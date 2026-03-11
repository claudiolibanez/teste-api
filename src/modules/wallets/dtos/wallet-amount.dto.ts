import { createZodDto } from 'nestjs-zod'

import { walletAmountSchema } from '@/modules/wallets/schemas/wallets.schema'

export class WalletAmountDto extends createZodDto(walletAmountSchema) {}
