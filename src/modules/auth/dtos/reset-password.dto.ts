import { ApiProperty } from '@nestjs/swagger'

export class ResetPasswordDto {
  @ApiProperty({ example: 'd784f8f3e836f553eb2e7e0f0562...' })
  token!: string

  @ApiProperty({ example: 'NewStrongPass#123' })
  newPassword!: string
}
