import { randomUUID } from 'node:crypto'

import { Injectable } from '@nestjs/common'

import { EnvService } from '@/modules/env/env.service'
import { LoggerService } from '@/modules/logger/logger.service'
import type {
  StorageProvider,
  StorageUploadInput,
  StorageUploadResult,
} from '@/modules/storage/storage.types'

type S3SdkModule = {
  DeleteObjectCommand: new (args: Record<string, unknown>) => unknown
  PutObjectCommand: new (args: Record<string, unknown>) => unknown
  S3Client: new (args: Record<string, unknown>) => {
    send(command: unknown): Promise<unknown>
  }
}

@Injectable()
export class S3StorageProvider implements StorageProvider {
  private client: { send(command: unknown): Promise<unknown> } | null = null
  private sdkModule: S3SdkModule | null = null

  constructor(
    private readonly envService: EnvService,
    private readonly logger: LoggerService,
  ) {}

  async upload(input: StorageUploadInput): Promise<StorageUploadResult> {
    const client = await this.getClient()
    const sdk = await this.getSdkModule()
    const bucket = this.requireBucket()
    const key = this.buildKey(input.filename, input.folder)

    await client.send(
      new sdk.PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: input.buffer,
        ContentType: input.contentType,
      }),
    )

    return {
      key,
      provider: 's3',
      url: this.getUrl(key),
      contentType: input.contentType ?? null,
      size: input.buffer.length,
    }
  }

  async delete(key: string): Promise<void> {
    const client = await this.getClient()
    const sdk = await this.getSdkModule()

    await client.send(
      new sdk.DeleteObjectCommand({
        Bucket: this.requireBucket(),
        Key: key,
      }),
    )
  }

  getUrl(key: string): string | null {
    const baseUrl = this.envService.get('STORAGE_S3_PUBLIC_BASE_URL')

    if (baseUrl) {
      return `${baseUrl.replace(/\/+$/, '')}/${this.encodeKey(key)}`
    }

    const region = this.envService.get('STORAGE_S3_REGION')
    const bucket = this.requireBucket()

    return `https://${bucket}.s3.${region}.amazonaws.com/${this.encodeKey(key)}`
  }

  private async getClient() {
    if (this.client) {
      return this.client
    }

    const sdk = await this.getSdkModule()
    const region = this.envService.get('STORAGE_S3_REGION')
    const endpoint = this.envService.get('STORAGE_S3_ENDPOINT')
    const forcePathStyle = this.envService.get('STORAGE_S3_FORCE_PATH_STYLE')
    const accessKeyId = this.envService.get('STORAGE_S3_ACCESS_KEY_ID')
    const secretAccessKey = this.envService.get('STORAGE_S3_SECRET_ACCESS_KEY')
    const sessionToken = this.envService.get('STORAGE_S3_SESSION_TOKEN')

    this.client = new sdk.S3Client({
      region,
      ...(endpoint ? { endpoint } : {}),
      forcePathStyle,
      ...(accessKeyId && secretAccessKey
        ? {
            credentials: {
              accessKeyId,
              secretAccessKey,
              ...(sessionToken ? { sessionToken } : {}),
            },
          }
        : {}),
    })

    return this.client
  }

  private async getSdkModule() {
    if (this.sdkModule) {
      return this.sdkModule
    }

    try {
      // eslint-disable-next-line @typescript-eslint/no-implied-eval
      const dynamicImport = new Function(
        'moduleName',
        'return import(moduleName)',
      ) as (moduleName: string) => Promise<unknown>
      const loaded = await dynamicImport('@aws-sdk/client-s3')
      this.sdkModule = loaded as S3SdkModule
      return this.sdkModule
    } catch (error) {
      this.logger.error(error, {
        context: 'S3StorageProvider.getSdkModule',
      })
      throw new Error(
        'S3 provider requires dependency @aws-sdk/client-s3. Install it before using STORAGE_PROVIDER=s3.',
      )
    }
  }

  private buildKey(filename: string, folder?: string) {
    const safeFilename = this.sanitizeFilename(filename)
    const prefix = folder?.trim()
      ? `${folder.trim().replace(/^\/+|\/+$/g, '')}/`
      : ''

    return `${prefix}${randomUUID()}-${safeFilename}`
  }

  private sanitizeFilename(filename: string) {
    return filename.trim().replace(/[^a-zA-Z0-9._-]/g, '_')
  }

  private encodeKey(key: string) {
    return key
      .split('/')
      .map((part) => encodeURIComponent(part))
      .join('/')
  }

  private requireBucket() {
    const bucket = this.envService.get('STORAGE_S3_BUCKET')

    if (!bucket) {
      throw new Error('STORAGE_S3_BUCKET is required for provider s3')
    }

    return bucket
  }
}
