import { ApiProperty } from '@nestjs/swagger'

export class SetDefaultComissionPlanDto {
  @ApiProperty({
    format: 'uuid',
    example: '11111111-1111-1111-1111-111111111111',
  })
  comissionPlanId!: string
}
