import { ApiProperty } from '@nestjs/swagger'

import { AccountResponseDto } from '@/modules/accounts/dtos/account-response.dto'

export class AccountDetailsResponseDto extends AccountResponseDto {
  @ApiProperty({ nullable: true, example: 'Empresa Demo LTDA' })
  legalName!: string | null

  @ApiProperty({ nullable: true, example: 'Demo' })
  tradingName!: string | null

  @ApiProperty({ nullable: true, example: null })
  socialName!: string | null

  @ApiProperty({ nullable: true, example: null })
  motherName!: string | null

  @ApiProperty({ format: 'date-time', nullable: true, example: null })
  birthDate!: string | null

  @ApiProperty({ nullable: true, example: '9' })
  accountNumberDv!: string | null

  @ApiProperty({ example: false })
  isPoliticallyExposedPerson!: boolean
}
