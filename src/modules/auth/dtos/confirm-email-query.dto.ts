import { ApiProperty } from '@nestjs/swagger'

export class ConfirmEmailQueryDto {
  @ApiProperty({ example: 'f3f80c8c48c0fd9a0d06f4cf9df8...' })
  token!: string
}
