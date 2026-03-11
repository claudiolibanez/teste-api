import { ApiPropertyOptional } from '@nestjs/swagger'

export class UpdateTenantDto {
  @ApiPropertyOptional({ example: 'Tenant Demo Atualizado LTDA' })
  name?: string

  @ApiPropertyOptional({ example: 'demo-updated' })
  slug?: string

  @ApiPropertyOptional({
    enum: ['ACTIVE', 'INACTIVE', 'SUSPENDED'],
    example: 'ACTIVE',
  })
  status?: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED'
}
