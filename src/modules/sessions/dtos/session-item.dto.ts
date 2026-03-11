import { ApiProperty } from '@nestjs/swagger'

export class SessionItemDto {
  @ApiProperty({
    format: 'uuid',
    example: '6e6f554f-4ce4-40ac-b68d-7f5304f4a97b',
  })
  id!: string

  @ApiProperty({
    nullable: true,
    example: 'Mozilla/5.0 (Macintosh; Intel Mac OS X)',
  })
  userAgent!: string | null

  @ApiProperty({ nullable: true, example: '187.23.14.10' })
  ipAddress!: string | null

  @ApiProperty({ nullable: true, example: 'MacBook Pro' })
  deviceName!: string | null

  @ApiProperty({ format: 'date-time', example: '2026-03-02T13:10:00.000Z' })
  createdAt!: string

  @ApiProperty({
    nullable: true,
    format: 'date-time',
    example: '2026-03-02T14:15:00.000Z',
  })
  lastSeenAt!: string | null

  @ApiProperty({
    nullable: true,
    format: 'date-time',
    example: '2026-03-09T13:10:00.000Z',
  })
  expiresAt!: string | null

  @ApiProperty({
    nullable: true,
    format: 'date-time',
    example: null,
  })
  revokedAt!: string | null

  @ApiProperty({
    nullable: true,
    format: 'date-time',
    example: '2026-03-02T13:12:00.000Z',
  })
  mfaCompletedAt!: string | null

  @ApiProperty({ nullable: true, example: 'TOTP' })
  mfaMethod!: string | null

  @ApiProperty({
    nullable: true,
    format: 'date-time',
    example: '2026-04-01T00:00:00.000Z',
  })
  mfaRememberedUntil!: string | null

  @ApiProperty({
    format: 'uuid',
    example: '8c8fce8f-c869-47d3-86f7-cf2d8d9e3f9b',
  })
  userId!: string

  @ApiProperty({
    nullable: true,
    format: 'uuid',
    example: '1e87da8d-a434-4f16-8ca9-586fce9dd45d',
  })
  tenantId!: string | null
}
