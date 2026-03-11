# Repository Testing Reference

## Commands

- Run the default Vitest suite from `vitest.config.ts`: `npm test`
- Watch tests during iteration: `npm run test:watch`
- Collect coverage: `npm run test:cov`
- Run e2e tests only: `npm run test:e2e`
- Run a narrow target when possible: `npx vitest run path/to/file.spec.ts`
- Prefer the narrow target first when you only changed one unit, to avoid pulling unrelated suites into the run.

## Current Repository Facts

- Base Vitest config lives in `vitest.config.ts`.
- E2E Vitest config lives in `vitest.config.e2e.ts`.
- Unit tests should use `*.spec.ts`.
- E2E tests should use `*.e2e-spec.ts`.
- No established body of existing unit tests may be present; derive placement from repository conventions when adjacent examples do not exist.

## Placement

- Prefer tests next to the unit under test.
- Typical service example: `src/modules/<feature>/services/<name>.service.spec.ts`
- If the repository keeps feature files flat, keep the spec next to the unit instead of forcing a new folder layout.

## Repository-Specific Rules

- Choose the smallest sufficient test level for the requested change.
- Keep controllers thin; business logic usually belongs in services and should be unit-tested there first.
- Use Zod as the source of truth for validation. Test schema behavior directly when input rules are important.
- Do not add redundant DTO validation tests unless NestJS transport integration is the point of the change.
- Do not claim tests were run unless they were actually executed.

## NestJS Unit-Test Patterns

### Plain service with mocked collaborators

```ts
import { beforeEach, describe, expect, it, vi } from 'vitest'

describe('ExampleService', () => {
  const dependency = {
    execute: vi.fn(),
  }

  let service: ExampleService

  beforeEach(() => {
    vi.clearAllMocks()
    service = new ExampleService(dependency as never)
  })

  it('returns the transformed result', async () => {
    dependency.execute.mockResolvedValue({ value: 2 })

    const result = await service.run()

    expect(dependency.execute).toHaveBeenCalledTimes(1)
    expect(result).toEqual({ value: 4 })
  })
})
```

### Focused Nest testing module

```ts
import { Test } from '@nestjs/testing'
import { beforeEach, describe, expect, it, vi } from 'vitest'

describe('ExampleService', () => {
  const repository = {
    findById: vi.fn(),
  }

  let service: ExampleService

  beforeEach(async () => {
    vi.clearAllMocks()

    const moduleRef = await Test.createTestingModule({
      providers: [
        ExampleService,
        { provide: ExampleRepository, useValue: repository },
      ],
    }).compile()

    service = moduleRef.get(ExampleService)
  })

  it('throws when the entity is missing', async () => {
    repository.findById.mockResolvedValue(null)

    await expect(service.load('abc')).rejects.toThrow('not found')
  })
})
```

## Heuristics

- Cover happy path plus the smallest high-value failure path.
- Mock IO, network, database, queue, cache, mail, time, randomness, and framework boundaries.
- Do not assert internal private calls unless they are exposed through observable behavior.
- Prefer deterministic factories or inline literals over opaque test builders unless repetition becomes substantial.
- Add one more test only when it protects a distinct regression.
