import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'

export class CreateUserDto {
  @ApiProperty({ example: 'Maria Souza' })
  name!: string

  @ApiProperty({ example: 'maria@tenant.com', format: 'email' })
  email!: string

  @ApiProperty({ example: 'StrongPass#123' })
  password!: string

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
