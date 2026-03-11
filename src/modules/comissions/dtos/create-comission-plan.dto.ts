import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'

export class CreateComissionPlanDto {
  @ApiProperty({ example: 'Plano de Comissão Parceiros' })
  name!: string

  @ApiPropertyOptional({ example: 'Comissão para contas parceiras' })
  description?: string

  @ApiPropertyOptional({ example: true, default: true })
  active?: boolean

  @ApiPropertyOptional({ example: '2026-03-05T00:00:00.000Z' })
  validFrom?: Date

  @ApiPropertyOptional({ example: null })
  validTo?: Date | null
}
