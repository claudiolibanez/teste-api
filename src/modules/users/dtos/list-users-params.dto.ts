import { ApiPropertyOptional } from '@nestjs/swagger'

export class ListUsersParamsDto {
  @ApiPropertyOptional({ example: 1, minimum: 1, default: 1 })
  page?: number

  @ApiPropertyOptional({ example: 20, minimum: 1, maximum: 100, default: 20 })
  limit?: number

  @ApiPropertyOptional({ example: 'Maria' })
  name?: string

  @ApiPropertyOptional({ example: 'maria@tenant.com' })
  email?: string

  @ApiPropertyOptional({
    enum: ['ADMIN', 'MANAGER', 'CLIENT'],
    example: 'MANAGER',
  })
  role?: 'ADMIN' | 'MANAGER' | 'CLIENT'

  @ApiPropertyOptional({ enum: ['ACTIVE', 'INACTIVE'], example: 'ACTIVE' })
  status?: 'ACTIVE' | 'INACTIVE'

  @ApiPropertyOptional({ example: true })
  isVerified?: boolean

  @ApiPropertyOptional({
    format: 'uuid',
    example: '4dd226f2-14cb-425a-bf36-e3b87f18b85d',
  })
  accountId?: string
}
