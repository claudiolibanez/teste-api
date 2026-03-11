# Repository E2E Testing Reference

## Commands

- Run the repository e2e suite: `npm run test:e2e`
- Run a narrow target through the e2e config: `npx vitest run --config ./vitest.config.e2e.ts path/to/file.e2e-spec.ts`
- Use the narrow target first when only one flow changed, then broaden only if needed.

## Current Repository Facts

- E2E Vitest config lives in `vitest.config.e2e.ts`.
- `vitest.config.e2e.ts` includes only `**/*.e2e-spec.ts`.
- The package script for e2e is `npm run test:e2e`.
- The repository may not yet have a populated `test/` directory; if none exists, create e2e specs there unless an existing local convention says otherwise.
- `package.json` includes `supertest` and `@types/supertest`, so in-process HTTP assertions are available.

## Placement

- Prefer `test/<feature>.e2e-spec.ts` for repository-level e2e coverage.
- Keep multiple endpoint scenarios in the same file only when they belong to one coherent user-facing flow.
- Avoid scattering e2e files beside every controller unless the repository later establishes that pattern.

## Repository-Specific Rules

- Choose e2e only when the real HTTP boundary or global NestJS behavior is the contract under test.
- Validate status codes, response payloads, authentication, authorization, and request validation where relevant.
- Do not duplicate every lower-level business rule already covered by unit or integration tests.
- Do not claim tests were run unless they were actually executed.
- If the flow depends on unavailable infrastructure, state the dependency gap explicitly instead of hiding it behind unrealistic mocks.

## NestJS E2E Patterns

### In-process HTTP assertion with `supertest`

```ts
import { type INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import request from 'supertest'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

describe('Health e2e', () => {
  let app: INestApplication

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile()

    app = moduleRef.createNestApplication()
    await app.init()
  })

  afterEach(async () => {
    await app.close()
  })

  it('returns the health payload', async () => {
    const response = await request(app.getHttpServer()).get('/health')

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ status: 'ok' })
  })
})
```

### Real app bootstrap with ephemeral port and `fetch`

```ts
import { type INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

describe('Health e2e', () => {
  let app: INestApplication
  let baseUrl: string

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile()

    app = moduleRef.createNestApplication()
    await app.init()
    await app.listen(0)

    const address = app.getHttpServer().address()

    if (!address || typeof address === 'string') {
      throw new Error('Expected an ephemeral TCP port')
    }

    baseUrl = `http://127.0.0.1:${address.port}`
  })

  afterEach(async () => {
    await app.close()
  })

  it('returns the health payload', async () => {
    const response = await fetch(`${baseUrl}/health`)
    const body = await response.json()

    expect(response.status).toBe(200)
    expect(body).toEqual({ status: 'ok' })
  })
})
```

### Authenticated flow with explicit headers

```ts
import { type INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

describe('Profile e2e', () => {
  let app: INestApplication
  let baseUrl: string

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile()

    app = moduleRef.createNestApplication()
    await app.init()
    await app.listen(0)

    const address = app.getHttpServer().address()

    if (!address || typeof address === 'string') {
      throw new Error('Expected an ephemeral TCP port')
    }

    baseUrl = `http://127.0.0.1:${address.port}`
  })

  afterEach(async () => {
    await app.close()
  })

  it('rejects unauthenticated requests', async () => {
    const response = await fetch(`${baseUrl}/profile`)

    expect(response.status).toBe(401)
  })
})
```

## Heuristics

- Cover one critical HTTP path plus the smallest failure path that protects the contract.
- Reuse shared bootstrap helpers only after repeated setup becomes noisy.
- Keep fixture data explicit so response assertions remain easy to audit.
- Escalate infrastructure setup only when the endpoint truly depends on it.
- Prefer `supertest` when you want in-process request assertions without binding a port.
- If an e2e task needs a library that is not installed in a future environment, call out the dependency gap before writing brittle workarounds.
