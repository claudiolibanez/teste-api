import { ApiProperty } from '@nestjs/swagger'

export class UserResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '8c8fce8f-c869-47d3-86f7-cf2d8d9e3f9b',
  })
  id!: string

  @ApiProperty({ example: 'Maria Souza' })
  name!: string

  @ApiProperty({ format: 'email', example: 'maria@tenant.com' })
  email!: string

  @ApiProperty({ enum: ['ADMIN', 'MANAGER', 'CLIENT'], example: 'MANAGER' })
  role!: 'ADMIN' | 'MANAGER' | 'CLIENT'

  @ApiProperty({ enum: ['ACTIVE', 'INACTIVE'], example: 'ACTIVE' })
  status!: 'ACTIVE' | 'INACTIVE'

  @ApiProperty({ example: true })
  isVerified!: boolean

  @ApiProperty({
    format: 'uuid',
    nullable: true,
    example: '4dd226f2-14cb-425a-bf36-e3b87f18b85d',
  })
  accountId!: string | null

  @ApiProperty({
    format: 'uuid',
    nullable: true,
    example: '1e87da8d-a434-4f16-8ca9-586fce9dd45d',
  })
  tenantId!: string | null

  @ApiProperty({ format: 'date-time', example: '2026-03-02T14:30:00.000Z' })
  createdAt!: string

  @ApiProperty({ format: 'date-time', example: '2026-03-02T14:30:00.000Z' })
  updatedAt!: string
}
