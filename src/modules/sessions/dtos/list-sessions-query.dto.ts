import { ApiPropertyOptional } from '@nestjs/swagger'

export class ListSessionsQueryDto {
  @ApiPropertyOptional({
    format: 'uuid',
    description:
      'Opcional. Se informado, somente admin com scope platform pode consultar sessões de outro usuário.',
    example: '8c8fce8f-c869-47d3-86f7-cf2d8d9e3f9b',
  })
  userId?: string
}
