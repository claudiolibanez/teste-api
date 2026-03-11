import { ApiPropertyOptional } from '@nestjs/swagger'

export class UpdateUserDto {
  @ApiPropertyOptional({ example: 'Maria Souza Atualizada' })
  name?: string

  @ApiPropertyOptional({ example: 'maria@tenant.com', format: 'email' })
  email?: string

  @ApiPropertyOptional({ example: 'NewStrongPass#123' })
  password?: string

  @ApiPropertyOptional({
    enum: ['ADMIN', 'MANAGER', 'CLIENT'],
    example: 'ADMIN',
  })
  role?: 'ADMIN' | 'MANAGER' | 'CLIENT'

  @ApiPropertyOptional({ enum: ['ACTIVE', 'INACTIVE'], example: 'ACTIVE' })
  status?: 'ACTIVE' | 'INACTIVE'

  @ApiPropertyOptional({ example: true })
  isVerified?: boolean

  @ApiPropertyOptional({
    nullable: true,
    format: 'uuid',
    example: '4dd226f2-14cb-425a-bf36-e3b87f18b85d',
  })
  accountId?: string | null
}
