import { ApiProperty } from '@nestjs/swagger'

export class AuthMessageResponseDto {
  @ApiProperty({ example: 'Operação realizada com sucesso.' })
  message!: string
}
