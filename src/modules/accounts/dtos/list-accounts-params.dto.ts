import { ApiPropertyOptional } from '@nestjs/swagger'

export class ListAccountsParamsDto {
  @ApiPropertyOptional({ example: 1, minimum: 1, default: 1 })
  page?: number

  @ApiPropertyOptional({ example: 20, minimum: 1, maximum: 100, default: 20 })
  limit?: number

  @ApiPropertyOptional({ example: 'Empresa Demo' })
  name?: string

  @ApiPropertyOptional({ example: '12345678000199' })
  document?: string

  @ApiPropertyOptional({ enum: ['PERSON', 'COMPANY'], example: 'COMPANY' })
  personType?: 'PERSON' | 'COMPANY'

  @ApiPropertyOptional({
    enum: ['ACTIVE', 'INACTIVE', 'BLOCKED', 'SUSPENDED', 'CLOSED'],
    example: 'ACTIVE',
  })
  status?: 'ACTIVE' | 'INACTIVE' | 'BLOCKED' | 'SUSPENDED' | 'CLOSED'

  @ApiPropertyOptional({ enum: ['STANDARD', 'PARTNER'], example: 'STANDARD' })
  kind?: 'STANDARD' | 'PARTNER'

  @ApiPropertyOptional({ example: '00012345' })
  accountNumber?: string

  @ApiPropertyOptional({ example: 'financeiro@demo.com' })
  contactEmail?: string

  @ApiPropertyOptional({ example: '11999999999' })
  phoneNumber?: string
}
