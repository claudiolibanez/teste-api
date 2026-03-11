import { createZodDto } from 'nestjs-zod'

import { simulatorFeesResponseSchema } from '@/modules/simulator/schemas/simulator.schema'

export class SimulatorFeesResponseDto extends createZodDto(
  simulatorFeesResponseSchema,
) {}
