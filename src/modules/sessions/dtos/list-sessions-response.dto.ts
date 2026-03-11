import { ApiProperty } from '@nestjs/swagger'

import { SessionItemDto } from '@/modules/sessions/dtos/session-item.dto'

export class ListSessionsResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '8c8fce8f-c869-47d3-86f7-cf2d8d9e3f9b',
  })
  userId!: string

  @ApiProperty({ type: SessionItemDto, isArray: true })
  sessions!: SessionItemDto[]
}
