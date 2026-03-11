import { ApiProperty } from '@nestjs/swagger'

export class GetAccountParamsDto {
  @ApiProperty({
    format: 'uuid',
    example: '4dd226f2-14cb-425a-bf36-e3b87f18b85d',
  })
  id!: string
}
