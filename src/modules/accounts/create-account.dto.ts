import { createZodDto } from 'nestjs-zod'

import { createAccountSchema } from './accounts.schema'

export class CreateAccountDto extends createZodDto(createAccountSchema) {}
