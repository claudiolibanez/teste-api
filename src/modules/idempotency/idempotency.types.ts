export type IdempotencyState = 'in_progress' | 'completed' | 'failed'

export interface IdempotencyRecord {
  key: string
  scope: string
  fingerprint: string
  state: IdempotencyState
  responseCode?: number
  responseBody?: unknown
  errorMessage?: string
  createdAt: string
  updatedAt: string
}

export interface ReserveIdempotencyInput {
  key: string
  scope: string
  fingerprintSource: unknown
}

export type ReserveIdempotencyResult =
  | {
      status: 'reserved'
      record: IdempotencyRecord
    }
  | {
      status: 'replayed'
      record: IdempotencyRecord
    }
  | {
      status: 'in_progress'
      record: IdempotencyRecord
    }
