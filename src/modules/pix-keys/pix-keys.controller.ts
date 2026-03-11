import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
} from '@nestjs/common'
import {
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger'

import { Permissions } from '@/modules/auth/decorators/permissions.decorator'
import { Roles } from '@/modules/auth/decorators/roles.decorator'
import { Scopes } from '@/modules/auth/decorators/scopes.decorator'
import { CreatePixKeyDto } from '@/modules/pix-keys/dtos/create-pix-key.dto'
import { PixKeyIdParamsDto } from '@/modules/pix-keys/dtos/pix-key-id-params.dto'
import { PixKeyResponseDto } from '@/modules/pix-keys/dtos/pix-key-response.dto'
import { PixKeysService } from '@/modules/pix-keys/pix-keys.service'
import { createPixKeySchema } from '@/modules/pix-keys/schemas/pix-keys.schema'

@ApiTags('Pix Keys')
@Scopes('platform', 'tenant')
@Roles('ADMIN', 'MANAGER')
@Controller('pix-keys')
export class PixKeysController {
  constructor(private readonly pixKeysService: PixKeysService) {}

  @Post()
  @Permissions('pix-keys:create')
  @ApiOperation({ summary: 'Cria chave Pix para a conta informada' })
  @ApiCreatedResponse({ type: PixKeyResponseDto })
  create(@Body() body: CreatePixKeyDto) {
    return this.pixKeysService.create(createPixKeySchema.parse(body))
  }

  @Get()
  @Permissions('pix-keys:read')
  @ApiOperation({ summary: 'Lista chaves Pix do tenant corrente' })
  @ApiOkResponse({ type: PixKeyResponseDto, isArray: true })
  findAll() {
    return this.pixKeysService.findAll()
  }

  @Delete(':id')
  @Permissions('pix-keys:delete')
  @HttpCode(204)
  @ApiOperation({ summary: 'Remove chave Pix pelo id' })
  @ApiNoContentResponse()
  async remove(@Param() params: PixKeyIdParamsDto) {
    await this.pixKeysService.remove(params.id)
  }
}
