import { ApiPropertyOptional } from '@nestjs/swagger'

export class ResendVerifyEmailDto {
  @ApiPropertyOptional({ format: 'email', example: 'maria@tenant.com' })
  email?: string
}
