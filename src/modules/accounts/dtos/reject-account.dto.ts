import { ApiProperty } from '@nestjs/swagger'

export class RejectAccountDto {
  @ApiProperty({ example: 'Documentação inconsistente para aprovação.' })
  reason!: string
}
