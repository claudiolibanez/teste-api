import { createZodDto } from 'nestjs-zod'

import { simulatorCommissionsResponseSchema } from '@/modules/simulator/schemas/simulator.schema'

export class SimulatorCommissionsResponseDto extends createZodDto(
  simulatorCommissionsResponseSchema,
) {}
