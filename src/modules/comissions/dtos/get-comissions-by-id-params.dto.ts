import { ApiProperty } from '@nestjs/swagger'

export class GetComissionsByIdParamsDto {
  @ApiProperty({
    format: 'uuid',
    example: '0d7b7e0d-7f70-4b3e-9d9a-f213fd9bc7cb',
  })
  id!: string
}
