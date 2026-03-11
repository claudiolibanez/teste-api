import { ApiProperty } from '@nestjs/swagger'

export class SignInDto {
  @ApiProperty({ format: 'email', example: 'maria@tenant.com' })
  email!: string

  @ApiProperty({ example: 'StrongPass#123' })
  password!: string
}
