import { createZodDto } from 'nestjs-zod'

import { simulatorQuoteResponseSchema } from '@/modules/simulator/schemas/simulator.schema'

export class SimulatorQuoteResponseDto extends createZodDto(
  simulatorQuoteResponseSchema,
) {}
