import { ApiPropertyOptional } from '@nestjs/swagger'

export class UpdateFeePolicyDto {
  @ApiPropertyOptional({
    enum: [
      'PIX',
      'BANK_SLIP',
      'CARD',
      'TED',
      'DOC',
      'WIRE',
      'INTRALEDGER',
      'INTERNAL',
      'MANUAL',
    ],
    example: 'PIX',
  })
  method?:
    | 'PIX'
    | 'BANK_SLIP'
    | 'CARD'
    | 'TED'
    | 'DOC'
    | 'WIRE'
    | 'INTRALEDGER'
    | 'INTERNAL'
    | 'MANUAL'

  @ApiPropertyOptional({
    enum: ['IN', 'OUT', 'REFUND', 'ADJUST'],
    example: 'OUT',
  })
  appliesTo?: 'IN' | 'OUT' | 'REFUND' | 'ADJUST'

  @ApiPropertyOptional({ example: 120 })
  percentBps?: number

  @ApiPropertyOptional({ example: 0.99 })
  fixedAmount?: number

  @ApiPropertyOptional({ example: 0 })
  minFee?: number

  @ApiPropertyOptional({ example: 12 })
  maxFee?: number

  @ApiPropertyOptional({ example: 'BRL' })
  currency?: string

  @ApiPropertyOptional({ example: '2026-03-05T00:00:00.000Z' })
  validFrom?: Date

  @ApiPropertyOptional({ example: null, nullable: true })
  validTo?: Date | null

  @ApiPropertyOptional({ example: true })
  active?: boolean

  @ApiPropertyOptional({
    format: 'uuid',
    example: '11111111-1111-1111-1111-111111111111',
    nullable: true,
  })
  planId?: string | null

  @ApiPropertyOptional({
    format: 'uuid',
    example: '22222222-2222-2222-2222-222222222222',
    nullable: true,
  })
  accountId?: string | null
}
