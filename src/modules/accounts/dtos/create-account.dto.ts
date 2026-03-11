import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'

export class CreateAccountDto {
  @ApiProperty({ example: 'Empresa Demo LTDA' })
  name!: string

  @ApiProperty({ example: '12345678000199' })
  document!: string

  @ApiProperty({ enum: ['PERSON', 'COMPANY'], example: 'COMPANY' })
  personType!: 'PERSON' | 'COMPANY'

  @ApiProperty({ example: '00012345' })
  accountNumber!: string

  @ApiPropertyOptional({ example: '9' })
  accountNumberDv?: string

  @ApiPropertyOptional({ example: 'Empresa Demo LTDA' })
  legalName?: string

  @ApiPropertyOptional({ example: 'Demo' })
  tradingName?: string

  @ApiPropertyOptional({ example: '11999999999' })
  phoneNumber?: string

  @ApiPropertyOptional({ example: 'financeiro@demo.com', format: 'email' })
  contactEmail?: string

  @ApiPropertyOptional({ example: 'Nome Social Exemplo' })
  socialName?: string

  @ApiPropertyOptional({ example: 'Nome da Mãe' })
  motherName?: string

  @ApiPropertyOptional({
    example: '1990-01-01T00:00:00.000Z',
    format: 'date-time',
  })
  birthDate?: string

  @ApiPropertyOptional({ example: false })
  isPoliticallyExposedPerson?: boolean
}
