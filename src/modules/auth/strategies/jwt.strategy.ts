import { Injectable } from '@nestjs/common'
import { PassportStrategy } from '@nestjs/passport'
import { ExtractJwt, Strategy } from 'passport-jwt'
import { z } from 'zod'

import { EnvService } from '@/modules/env/env.service'

const tokenPayloadSchema = z.object({
  sub: z.string().uuid(),
  scope: z.enum(['platform', 'tenant']).default('tenant'),
  tenantId: z.string().uuid().optional(),
  roles: z.array(z.string()).optional(),
  permissions: z.array(z.string()).optional(),
})

export type UserPayload = z.infer<typeof tokenPayloadSchema>

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(config: EnvService) {
    const publicKey = config.get('JWT_PUBLIC_KEY')

    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        ExtractJwt.fromAuthHeaderAsBearerToken(),
        (req) => {
          const token = req?.query?.access_token
          if (Array.isArray(token)) return token[0]
          return typeof token === 'string' ? token : null
        },
      ]),
      secretOrKey: Buffer.from(publicKey, 'base64'),
      algorithms: ['RS256'],
    })
  }

  validate(payload: UserPayload) {
    return tokenPayloadSchema.parse(payload)
  }
}
