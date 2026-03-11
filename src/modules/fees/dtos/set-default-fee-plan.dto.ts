import { ApiProperty } from '@nestjs/swagger'

export class SetDefaultFeePlanDto {
  @ApiProperty({
    format: 'uuid',
    example: '11111111-1111-1111-1111-111111111111',
  })
  feePlanId!: string
}
