import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'

export class CreateTenantDto {
  @ApiProperty({ example: 'Tenant Demo LTDA' })
  name!: string

  @ApiProperty({ example: 'demo' })
  slug!: string

  @ApiPropertyOptional({
    enum: ['ACTIVE', 'INACTIVE', 'SUSPENDED'],
    example: 'ACTIVE',
  })
  status?: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED'
}
