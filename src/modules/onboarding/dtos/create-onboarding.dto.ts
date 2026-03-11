import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'

class OnboardingAddressDto {
  @ApiProperty({ example: '01310-100' })
  postalCode!: string

  @ApiProperty({ example: 'Avenida Paulista' })
  street!: string

  @ApiProperty({ example: '1000' })
  number!: string

  @ApiPropertyOptional({ example: 'Conjunto 101' })
  addressComplement?: string

  @ApiProperty({ example: 'Bela Vista' })
  neighborhood!: string

  @ApiProperty({ example: 'Sao Paulo' })
  city!: string

  @ApiProperty({ example: 'SP' })
  state!: string
}

class OnboardingPartnerDto {
  @ApiProperty({ example: '12345678900' })
  documentNumber!: string

  @ApiProperty({ example: 'Joao Silva' })
  fullName!: string

  @ApiPropertyOptional({ example: 'Joao' })
  socialName?: string

  @ApiProperty({ example: 'Maria Silva' })
  motherName!: string

  @ApiProperty({ example: '1990-01-01T00:00:00.000Z' })
  birthDate!: Date

  @ApiProperty({ example: '11999999999' })
  phoneNumber!: string

  @ApiProperty({ example: 'joao@empresa.com' })
  email!: string

  @ApiPropertyOptional({ example: false })
  isPoliticallyExposedPerson?: boolean
}

export class CreateOnboardingDto {
  @ApiProperty({ enum: ['PERSON', 'COMPANY'], example: 'PERSON' })
  personType!: 'PERSON' | 'COMPANY'

  @ApiProperty({ example: 'Maria Souza' })
  name!: string

  @ApiProperty({ example: '12345678900' })
  document!: string

  @ApiProperty({ format: 'email', example: 'maria@tenant.com' })
  email!: string

  @ApiProperty({ example: 'StrongPass#123' })
  password!: string

  @ApiPropertyOptional({ example: '11999999999' })
  phoneNumber?: string

  @ApiPropertyOptional({ example: 'Conta Maria Souza' })
  accountName?: string

  @ApiPropertyOptional({ example: 'Empresa XPTO LTDA' })
  legalName?: string

  @ApiPropertyOptional({ example: 'XPTO' })
  tradingName?: string

  @ApiPropertyOptional({ example: 'Maria' })
  socialName?: string

  @ApiPropertyOptional({ example: 'Ana Souza' })
  motherName?: string

  @ApiPropertyOptional({ example: '1990-01-01T00:00:00.000Z' })
  birthDate?: Date

  @ApiPropertyOptional({ example: false })
  isPoliticallyExposedPerson?: boolean

  @ApiPropertyOptional({ example: 'A1B2C3D4E5' })
  managerCode?: string

  @ApiProperty({ type: OnboardingAddressDto })
  address!: OnboardingAddressDto

  @ApiPropertyOptional({ type: OnboardingPartnerDto, isArray: true })
  partners?: OnboardingPartnerDto[]
}
