import { ApiProperty } from '@nestjs/swagger'

export class RevokeSessionParamsDto {
  @ApiProperty({
    format: 'uuid',
    example: '6e6f554f-4ce4-40ac-b68d-7f5304f4a97b',
  })
  id!: string
}
