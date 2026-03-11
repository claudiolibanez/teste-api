import { Global, Module } from '@nestjs/common'

import { EnvModule } from '@/modules/env/env.module'
import { EnvService } from '@/modules/env/env.service'
import { LoggerModule } from '@/modules/logger/logger.module'
import { DiskStorageProvider } from '@/modules/storage/providers/disk-storage.provider'
import { S3StorageProvider } from '@/modules/storage/providers/s3-storage.provider'
import { STORAGE_PROVIDER_TOKEN } from '@/modules/storage/storage.constants'
import { StorageService } from '@/modules/storage/storage.service'

@Global()
@Module({
  imports: [EnvModule, LoggerModule],
  providers: [
    DiskStorageProvider,
    S3StorageProvider,
    {
      provide: STORAGE_PROVIDER_TOKEN,
      inject: [EnvService, DiskStorageProvider, S3StorageProvider],
      useFactory: (
        envService: EnvService,
        diskStorageProvider: DiskStorageProvider,
        s3StorageProvider: S3StorageProvider,
      ) => {
        const selectedProvider = envService.get('STORAGE_PROVIDER')

        if (selectedProvider === 's3') {
          return s3StorageProvider
        }

        return diskStorageProvider
      },
    },
    StorageService,
  ],
  exports: [StorageService],
})
export class StorageModule {}
