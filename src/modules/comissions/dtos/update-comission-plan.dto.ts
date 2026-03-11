import { ApiPropertyOptional } from '@nestjs/swagger'

export class UpdateComissionPlanDto {
  @ApiPropertyOptional({ example: 'Plano de Comissão Gold' })
  name?: string

  @ApiPropertyOptional({
    example: 'Plano para parceiros premium',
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
