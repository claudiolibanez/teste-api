import { ApiProperty } from '@nestjs/swagger'

export class ChangePasswordDto {
  @ApiProperty({ example: 'StrongPass#123' })
  currentPassword!: string

  @ApiProperty({ example: 'NewStrongPass#123' })
  newPassword!: string
}
