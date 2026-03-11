import { Body, Controller, Patch } from '@nestjs/common'
import {
  ApiBadRequestResponse,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger'

import { CurrentUser } from '@/modules/auth/decorators/current-user.decorator'
import { Permissions } from '@/modules/auth/decorators/permissions.decorator'
import { Roles } from '@/modules/auth/decorators/roles.decorator'
import { Scopes } from '@/modules/auth/decorators/scopes.decorator'
import type { UserPayload } from '@/modules/auth/strategies/jwt.strategy'
import { TenantLegalSettingsResponseDto } from '@/modules/settings/dtos/tenant-legal-settings-response.dto'
import { UpdateTenantLegalSettingsDto } from '@/modules/settings/dtos/update-tenant-legal-settings.dto'
import { SettingsService } from '@/modules/settings/settings.service'

@ApiTags('Settings')
@ApiUnauthorizedResponse({
  description: 'Token ausente, inválido ou expirado.',
})
@ApiForbiddenResponse({
  description:
    'Ação permitida apenas para admin com escopo tenant ou platform.',
})
@Scopes('platform', 'tenant')
@Roles('ADMIN')
@Controller('settings')
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Patch('legal-documents')
  @ApiOperation({
    summary: 'Atualiza termos de uso e política de privacidade por tenant',
  })
  @ApiOkResponse({
    description: 'Configurações legais atualizadas com sucesso.',
    type: TenantLegalSettingsResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Payload inválido.',
  })
  @Permissions('settings:update')
  updateLegalDocuments(
    @Body() body: UpdateTenantLegalSettingsDto,
    @CurrentUser() actor: UserPayload,
  ) {
    return this.settingsService.updateTenantLegalSettings(body, actor)
  }
}
