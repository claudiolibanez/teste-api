import { ApiPropertyOptional } from '@nestjs/swagger'

export class ListManagerCodesQueryDto {
  @ApiPropertyOptional({ example: 1, minimum: 1, default: 1 })
  page?: number

  @ApiPropertyOptional({ example: 20, minimum: 1, maximum: 100, default: 20 })
  limit?: number

  @ApiPropertyOptional({
    enum: ['ACTIVE', 'INACTIVE', 'EXPIRED', 'REVOKED'],
    example: 'ACTIVE',
  })
  status?: 'ACTIVE' | 'INACTIVE' | 'EXPIRED' | 'REVOKED'
}
