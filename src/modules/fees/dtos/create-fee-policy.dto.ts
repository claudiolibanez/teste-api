import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'

export class CreateFeePolicyDto {
  @ApiProperty({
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
  method!:
    | 'PIX'
    | 'BANK_SLIP'
    | 'CARD'
    | 'TED'
    | 'DOC'
    | 'WIRE'
    | 'INTRALEDGER'
    | 'INTERNAL'
    | 'MANUAL'

  @ApiProperty({ enum: ['IN', 'OUT', 'REFUND', 'ADJUST'], example: 'IN' })
  appliesTo!: 'IN' | 'OUT' | 'REFUND' | 'ADJUST'

  @ApiPropertyOptional({
    example: 150,
    description: 'Percentual em basis points (150 = 1.50%)',
    default: 0,
  })
  percentBps?: number

  @ApiPropertyOptional({ example: 1.25, default: 0 })
  fixedAmount?: number

  @ApiPropertyOptional({ example: 0, default: 0 })
  minFee?: number

  @ApiPropertyOptional({
    example: 15,
    default: 0,
    description: '0 desabilita teto máximo.',
  })
  maxFee?: number

  @ApiProperty({ example: 'BRL', minLength: 3, maxLength: 3 })
  currency!: string

  @ApiPropertyOptional({ example: '2026-03-05T00:00:00.000Z' })
  validFrom?: Date

  @ApiPropertyOptional({ example: null, nullable: true })
  validTo?: Date | null

  @ApiPropertyOptional({ example: true, default: true })
  active?: boolean

  @ApiPropertyOptional({
    format: 'uuid',
    example: '11111111-1111-1111-1111-111111111111',
  })
  planId?: string

  @ApiPropertyOptional({
    format: 'uuid',
    example: '22222222-2222-2222-2222-222222222222',
  })
  accountId?: string
}
