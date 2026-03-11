import { randomUUID } from 'node:crypto'
import { mkdir, unlink, writeFile } from 'node:fs/promises'
import path from 'node:path'

import { Injectable } from '@nestjs/common'

import { EnvService } from '@/modules/env/env.service'
import type {
  StorageProvider,
  StorageUploadInput,
  StorageUploadResult,
} from '@/modules/storage/storage.types'

@Injectable()
export class DiskStorageProvider implements StorageProvider {
  private readonly baseDir: string

  constructor(private readonly envService: EnvService) {
    this.baseDir = path.resolve(
      process.cwd(),
      this.envService.get('STORAGE_DISK_DIR'),
    )
  }

  async upload(input: StorageUploadInput): Promise<StorageUploadResult> {
    const safeFilename = this.sanitizeFilename(input.filename)
    const key = this.buildKey(safeFilename, input.folder)
    const targetPath = path.join(this.baseDir, key)

    await mkdir(path.dirname(targetPath), { recursive: true })
    await writeFile(targetPath, input.buffer)

    return {
      key,
      provider: 'disk',
      url: this.getUrl(key),
      contentType: input.contentType ?? null,
      size: input.buffer.length,
    }
  }

  async delete(key: string): Promise<void> {
    const targetPath = path.join(this.baseDir, key)

    try {
      await unlink(targetPath)
    } catch {
      // noop
    }
  }

  getUrl(key: string): string {
    const normalized = key.replaceAll('\\', '/')
    return `/upload/${normalized}`
  }

  private buildKey(filename: string, folder?: string) {
    const prefix = folder?.trim()
      ? `${folder.trim().replace(/^\/+|\/+$/g, '')}/`
      : ''
    return `${prefix}${randomUUID()}-${filename}`
  }

  private sanitizeFilename(filename: string) {
    const base = path.basename(filename).trim()
    return base.replace(/[^a-zA-Z0-9._-]/g, '_')
  }
}
