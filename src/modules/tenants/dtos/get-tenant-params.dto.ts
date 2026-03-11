import { ApiProperty } from '@nestjs/swagger'

export class GetTenantParamsDto {
  @ApiProperty({
    format: 'uuid',
    example: '1e87da8d-a434-4f16-8ca9-586fce9dd45d',
  })
  id!: string
}
