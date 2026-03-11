import { ApiProperty } from '@nestjs/swagger'

export class RevokeSessionResponseDto {
  @ApiProperty({ example: true })
  revoked!: boolean

  @ApiProperty({
    format: 'uuid',
    example: '6e6f554f-4ce4-40ac-b68d-7f5304f4a97b',
  })
  sessionId!: string

  @ApiProperty({
    format: 'uuid',
    example: '8c8fce8f-c869-47d3-86f7-cf2d8d9e3f9b',
  })
  userId!: string

  @ApiProperty({ format: 'date-time', example: '2026-03-02T14:20:00.000Z' })
  revokedAt!: string
}
