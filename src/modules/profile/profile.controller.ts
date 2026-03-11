import { Controller, Get } from '@nestjs/common'
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger'

import { CurrentUser } from '@/modules/auth/decorators/current-user.decorator'
import { Permissions } from '@/modules/auth/decorators/permissions.decorator'
import { Scopes } from '@/modules/auth/decorators/scopes.decorator'
import { AuthUserResponseDto } from '@/modules/auth/dtos/auth-user-response.dto'
import type { UserPayload } from '@/modules/auth/strategies/jwt.strategy'
import { ProfileService } from '@/modules/profile/profile.service'

@ApiTags('Profile')
@Controller('profile')
export class ProfileController {
  constructor(private readonly profileService: ProfileService) {}

  @Scopes('platform', 'tenant')
  @Permissions('profile:read')
  @ApiBearerAuth('BearerAuth')
  @Get('me')
  @ApiOperation({ summary: 'Retorna perfil do usuário autenticado' })
  @ApiOkResponse({
    description: 'Perfil do usuário.',
    type: AuthUserResponseDto,
  })
  me(@CurrentUser() user: UserPayload) {
    return this.profileService.me(user)
  }
}
