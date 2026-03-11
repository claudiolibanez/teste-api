import { ApiProperty } from '@nestjs/swagger'

export class ForgotPasswordDto {
  @ApiProperty({ format: 'email', example: 'maria@tenant.com' })
  email!: string
}
