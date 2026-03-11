import { Injectable } from '@nestjs/common'
import bcrypt from 'bcryptjs'

@Injectable()
export class HasherService {
  private readonly rounds = 10

  async hash(value: string): Promise<string> {
    return bcrypt.hash(value, this.rounds)
  }

  async compare(value: string, hashed: string): Promise<boolean> {
    return bcrypt.compare(value, hashed)
  }
}
