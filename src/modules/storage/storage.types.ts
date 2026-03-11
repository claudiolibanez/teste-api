export type StorageProviderName = 'disk' | 's3'

export interface StorageUploadInput {
  filename: string
  buffer: Buffer
  contentType?: string
  folder?: string
}

export interface StorageUploadResult {
  key: string
  provider: StorageProviderName
  url: string | null
  contentType: string | null
  size: number
}

export interface StorageProvider {
  upload(input: StorageUploadInput): Promise<StorageUploadResult>
  delete(key: string): Promise<void>
  getUrl(key: string): string | null
}
