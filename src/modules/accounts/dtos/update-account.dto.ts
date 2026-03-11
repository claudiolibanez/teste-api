import { ApiPropertyOptional } from '@nestjs/swagger'

export class UpdateAccountDto {
  @ApiPropertyOptional({ example: 'Empresa Demo LTDA Atualizada' })
  name?: string

  @ApiPropertyOptional({ example: '12345678000199' })
  document?: string

  @ApiPropertyOptional({ enum: ['PERSON', 'COMPANY'], example: 'COMPANY' })
  personType?: 'PERSON' | 'COMPANY'

  @ApiPropertyOptional({ example: '00012345' })
  accountNumber?: string

  @ApiPropertyOptional({ nullable: true, example: '9' })
  accountNumberDv?: string | null

  @ApiPropertyOptional({ nullable: true, example: 'Empresa Demo LTDA' })
  legalName?: string | null

  @ApiPropertyOptional({ nullable: true, example: 'Demo' })
  tradingName?: string | null

  @ApiPropertyOptional({ nullable: true, example: '11999999999' })
  phoneNumber?: string | null

  @ApiPropertyOptional({
    nullable: true,
    example: 'financeiro+novo@demo.com',
    format: 'email',
  })
  contactEmail?: string | null

  @ApiPropertyOptional({ nullable: true, example: 'Nome Social Exemplo' })
  socialName?: string | null

  @ApiPropertyOptional({ nullable: true, example: 'Nome da Mãe' })
  motherName?: string | null

  @ApiPropertyOptional({
    nullable: true,
    example: '1990-01-01T00:00:00.000Z',
    format: 'date-time',
  })
  birthDate?: string | null

  @ApiPropertyOptional({ example: false })
  isPoliticallyExposedPerson?: boolean

  @ApiPropertyOptional({ enum: ['STANDARD', 'PARTNER'], example: 'STANDARD' })
  kind?: 'STANDARD' | 'PARTNER'
}
