import { ApiProperty } from '@nestjs/swagger'

export class RevokeAllSessionsResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '8c8fce8f-c869-47d3-86f7-cf2d8d9e3f9b',
  })
  userId!: string

  @ApiProperty({ example: 3 })
  revokedCount!: number
}
