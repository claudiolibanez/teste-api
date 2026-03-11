import { ApiProperty } from '@nestjs/swagger'

export class TenantResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '1e87da8d-a434-4f16-8ca9-586fce9dd45d',
  })
  id!: string

  @ApiProperty({ example: 'Tenant Demo LTDA' })
  name!: string

  @ApiProperty({ example: 'demo' })
  slug!: string

  @ApiProperty({
    enum: ['ACTIVE', 'INACTIVE', 'SUSPENDED'],
    example: 'ACTIVE',
  })
  status!: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED'

  @ApiProperty({
    format: 'uuid',
    nullable: true,
    example: null,
  })
  primaryDomainId!: string | null

  @ApiProperty({ format: 'date-time', example: '2026-03-02T14:35:00.000Z' })
  createdAt!: string

  @ApiProperty({ format: 'date-time', example: '2026-03-02T14:35:00.000Z' })
  updatedAt!: string

  @ApiProperty({
    format: 'date-time',
    nullable: true,
    example: null,
  })
  deletedAt!: string | null
}
