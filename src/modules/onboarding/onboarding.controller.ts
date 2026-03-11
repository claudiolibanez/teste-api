import { Body, Controller, Post } from '@nestjs/common'
import {
  ApiBadRequestResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger'

import { RoutePublic } from '@/modules/auth/decorators/route.public'
import { CreateOnboardingDto } from '@/modules/onboarding/dtos/create-onboarding.dto'
import { OnboardingService } from '@/modules/onboarding/onboarding.service'
import { createOnboardingSchema } from '@/modules/onboarding/schemas/onboarding.schema'

@ApiTags('Onboarding')
@Controller('onboarding')
export class OnboardingController {
  constructor(private readonly onboardingService: OnboardingService) {}

  @Post('clients')
  @RoutePublic()
  @ApiOperation({
    summary:
      'Cria cliente PF/PJ no tenant corrente, com endereço, partners e código de manager opcional.',
  })
  @ApiCreatedResponse({ description: 'Cliente criado com sucesso.' })
  @ApiBadRequestResponse({ description: 'Payload inválido.' })
  @ApiForbiddenResponse({
    description: 'Onboarding disponível apenas para subdomínio de tenant.',
  })
  createClient(@Body() body: CreateOnboardingDto) {
    return this.onboardingService.createClient(
      createOnboardingSchema.parse(body),
    )
  }
}
