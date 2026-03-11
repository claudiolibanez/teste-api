import { createZodDto } from 'nestjs-zod'

import { simulatorInputSchema } from '@/modules/simulator/schemas/simulator.schema'

export class SimulatorInputDto extends createZodDto(simulatorInputSchema) {}
