import { ApiPropertyOptional } from '@nestjs/swagger'

export class ListTenantsParamsDto {
  @ApiPropertyOptional({ example: 1, minimum: 1 })
  page?: number

  @ApiPropertyOptional({ example: 20, minimum: 1, maximum: 100 })
  limit?: number

  @ApiPropertyOptional({ example: 'Demo' })
  name?: string

  @ApiPropertyOptional({ example: 'demo' })
  slug?: string

  @ApiPropertyOptional({
    enum: ['ACTIVE', 'INACTIVE', 'SUSPENDED'],
    example: 'ACTIVE',
  })
  status?: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED'
}
