import { ApiProperty } from '@nestjs/swagger'

export class AccountResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '4dd226f2-14cb-425a-bf36-e3b87f18b85d',
  })
  id!: string

  @ApiProperty({ example: 'Empresa Demo LTDA' })
  name!: string

  @ApiProperty({ example: '12345678000199' })
  document!: string

  @ApiProperty({ enum: ['PERSON', 'COMPANY'], example: 'COMPANY' })
  personType!: 'PERSON' | 'COMPANY'

  @ApiProperty({ example: 'ACTIVE' })
  status!: string

  @ApiProperty({ example: 'PENDING_APPROVAL' })
  onboardingStatus!: string

  @ApiProperty({ example: 'STANDARD' })
  kind!: string

  @ApiProperty({ example: '00012345' })
  accountNumber!: string

  @ApiProperty({
    format: 'email',
    nullable: true,
    example: 'financeiro@demo.com',
  })
  contactEmail!: string | null

  @ApiProperty({ nullable: true, example: '11999999999' })
  phoneNumber!: string | null

  @ApiProperty({
    format: 'uuid',
    example: '1e87da8d-a434-4f16-8ca9-586fce9dd45d',
  })
  tenantId!: string

  @ApiProperty({ format: 'date-time', example: '2026-03-02T14:35:00.000Z' })
  createdAt!: string

  @ApiProperty({ format: 'date-time', example: '2026-03-02T14:35:00.000Z' })
  updatedAt!: string
}
