import { ApiPropertyOptional } from '@nestjs/swagger'

export class UpdateFeePlanDto {
  @ApiPropertyOptional({ example: 'Plano PIX Premium' })
  name?: string

  @ApiPropertyOptional({
    example: 'Plano atualizado para contas premium',
    nullable: true,
  })
  description?: string | null

  @ApiPropertyOptional({ example: true })
  active?: boolean

  @ApiPropertyOptional({ example: '2026-03-05T00:00:00.000Z' })
  validFrom?: Date

  @ApiPropertyOptional({ example: null, nullable: true })
  validTo?: Date | null
}
