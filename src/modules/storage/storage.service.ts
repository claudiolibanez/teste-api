import { Inject, Injectable } from '@nestjs/common'

import { STORAGE_PROVIDER_TOKEN } from '@/modules/storage/storage.constants'
import type {
  StorageProvider,
  StorageUploadInput,
} from '@/modules/storage/storage.types'

@Injectable()
export class StorageService {
  constructor(
    @Inject(STORAGE_PROVIDER_TOKEN)
    private readonly storageProvider: StorageProvider,
  ) {}

  upload(input: StorageUploadInput) {
    return this.storageProvider.upload(input)
  }

  delete(key: string) {
    return this.storageProvider.delete(key)
  }

  getUrl(key: string) {
    return this.storageProvider.getUrl(key)
  }
}
