import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'

export class CreateFeePlanDto {
  @ApiProperty({ example: 'Plano PIX Padrão' })
  name!: string

  @ApiPropertyOptional({ example: 'Plano padrão para recebimentos PIX' })
  description?: string

  @ApiPropertyOptional({ example: true, default: true })
  active?: boolean

  @ApiPropertyOptional({ example: '2026-03-05T00:00:00.000Z' })
  validFrom?: Date

  @ApiPropertyOptional({ example: null })
  validTo?: Date | null
}
