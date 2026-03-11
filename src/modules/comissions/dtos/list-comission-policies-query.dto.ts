import { ApiPropertyOptional } from '@nestjs/swagger'

export class ListComissionPoliciesQueryDto {
  @ApiPropertyOptional({ example: 1, minimum: 1, default: 1 })
  page?: number

  @ApiPropertyOptional({ example: 20, minimum: 1, maximum: 100, default: 20 })
  limit?: number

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

  @ApiPropertyOptional({ enum: ['FEE', 'GROSS', 'NET'], example: 'FEE' })
  base?: 'FEE' | 'GROSS' | 'NET'

  @ApiPropertyOptional({ example: 'BRL' })
  currency?: string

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

  @ApiPropertyOptional({ example: true })
  active?: boolean
}
