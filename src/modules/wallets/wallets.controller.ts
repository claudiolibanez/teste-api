import { Body, Controller, Get, Param, Post } from '@nestjs/common'
import {
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger'

import { WalletAccountParamsDto } from '@/modules/wallets/dtos/wallet-account-params.dto'
import { WalletAmountDto } from '@/modules/wallets/dtos/wallet-amount.dto'
import { WalletBalanceResponseDto } from '@/modules/wallets/dtos/wallet-balance-response.dto'
import { WalletsService } from '@/modules/wallets/wallets.service'

@ApiTags('Wallets')
@Controller('wallets')
export class WalletsController {
  constructor(private readonly walletsService: WalletsService) {}

  @Get(':accountId/balance')
  @ApiOperation({ summary: 'Consulta saldo da carteira do cliente' })
  @ApiOkResponse({ type: WalletBalanceResponseDto })
  getBalance(@Param() params: WalletAccountParamsDto) {
    return this.walletsService.getBalance(params.accountId)
  }

  @Post(':accountId/add-balance')
  @ApiOperation({ summary: 'Adiciona saldo na carteira do cliente' })
  @ApiCreatedResponse({ type: WalletBalanceResponseDto })
  addBalance(
    @Param() params: WalletAccountParamsDto,
    @Body() body: WalletAmountDto,
  ) {
    return this.walletsService.addBalance(params.accountId, body.amount)
  }

  @Post(':accountId/block-balance')
  @ApiOperation({ summary: 'Bloqueia saldo da carteira do cliente' })
  @ApiCreatedResponse({ type: WalletBalanceResponseDto })
  blockBalance(
    @Param() params: WalletAccountParamsDto,
    @Body() body: WalletAmountDto,
  ) {
    return this.walletsService.blockBalance(params.accountId, body.amount)
  }

  @Post(':accountId/unblock-balance')
  @ApiOperation({ summary: 'Desbloqueia saldo da carteira do cliente' })
  @ApiCreatedResponse({ type: WalletBalanceResponseDto })
  unblockBalance(
    @Param() params: WalletAccountParamsDto,
    @Body() body: WalletAmountDto,
  ) {
    return this.walletsService.unblockBalance(params.accountId, body.amount)
  }

  @Post(':accountId/reset-balance')
  @ApiOperation({ summary: 'Zera o saldo da carteira do cliente' })
  @ApiCreatedResponse({ type: WalletBalanceResponseDto })
  resetBalance(@Param() params: WalletAccountParamsDto) {
    return this.walletsService.resetBalance(params.accountId)
  }
}
