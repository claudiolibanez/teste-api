import { ApiPropertyOptional } from '@nestjs/swagger'

export class CreateManagerCodeDto {
  @ApiPropertyOptional({ example: 100 })
  maxUsers?: number

  @ApiPropertyOptional({ example: true, default: true })
  isUnlimited?: boolean

  @ApiPropertyOptional({ example: '2026-03-05T00:00:00.000Z' })
  validFrom?: Date

  @ApiPropertyOptional({ example: null, nullable: true })
  validTo?: Date | null
}
