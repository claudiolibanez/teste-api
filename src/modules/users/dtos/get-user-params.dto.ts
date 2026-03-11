import { ApiProperty } from '@nestjs/swagger'

export class GetUserParamsDto {
  @ApiProperty({
    format: 'uuid',
    example: '8c8fce8f-c869-47d3-86f7-cf2d8d9e3f9b',
  })
  id!: string
}
