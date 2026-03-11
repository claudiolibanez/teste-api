import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'

export class ResolveEffectiveComissionPolicyQueryDto {
  @ApiProperty({
    format: 'uuid',
    example: '22222222-2222-2222-2222-222222222222',
  })
  accountId!: string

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

  @ApiProperty({ enum: ['IN', 'OUT', 'REFUND', 'ADJUST'], example: 'OUT' })
  appliesTo!: 'IN' | 'OUT' | 'REFUND' | 'ADJUST'

  @ApiProperty({ example: 'BRL' })
  currency!: string

  @ApiPropertyOptional({ example: '2026-03-05T00:00:00.000Z' })
  at?: Date
}
