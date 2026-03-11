import { ApiProperty } from '@nestjs/swagger'

import { AuthUserResponseDto } from '@/modules/auth/dtos/auth-user-response.dto'

export class SignUpResponseDto {
  @ApiProperty({ example: 'Cadastro realizado com sucesso.' })
  message!: string

  @ApiProperty({ type: AuthUserResponseDto })
  user!: AuthUserResponseDto
}
