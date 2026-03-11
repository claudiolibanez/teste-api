import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'

export class SignUpDto {
  @ApiProperty({ example: 'Maria Souza' })
  name!: string

  @ApiProperty({ format: 'email', example: 'maria@tenant.com' })
  email!: string

  @ApiProperty({ example: 'StrongPass#123' })
  password!: string

  @ApiProperty({ example: '12345678000199' })
  document!: string

  @ApiProperty({ enum: ['PERSON', 'COMPANY'], example: 'PERSON' })
  personType!: 'PERSON' | 'COMPANY'

  @ApiPropertyOptional({ example: 'Conta Maria Souza' })
  accountName?: string

  @ApiPropertyOptional({ example: '11999999999' })
  phoneNumber?: string
}
