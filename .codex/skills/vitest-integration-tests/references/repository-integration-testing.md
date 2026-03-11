# Repository Integration Testing Reference

## Commands

- Run the default Vitest suite from `vitest.config.ts`: `npm test`
- Watch tests during iteration: `npm run test:watch`
- Collect coverage: `npm run test:cov`
- Run e2e tests only: `npm run test:e2e`
- Run a narrow target when possible: `npx vitest run path/to/file.integration-spec.ts`
- If the local area already uses `*.spec.ts` for integration coverage, run that exact file path instead of forcing a rename.

## Current Repository Facts

- Base Vitest config lives in `vitest.config.ts`.
- E2E Vitest config lives in `vitest.config.e2e.ts`.
- `vitest.config.ts` does not restrict `include`, so `*.integration-spec.ts` is picked up by the default test command.
- E2E tests should use `*.e2e-spec.ts`.
- The repository may have little or no existing integration coverage; derive naming and placement from the nearest feature structure when no example exists.

## Placement

- Prefer tests next to the integration slice under test.
- Typical service example: `src/modules/<feature>/services/<name>.service.integration-spec.ts`
- Typical controller example: `src/modules/<feature>/controllers/<name>.controller.integration-spec.ts`
- If the repository keeps feature files flat, keep the integration spec next to the unit instead of forcing a new folder layout.

## Repository-Specific Rules

- Choose the smallest sufficient test level for the requested change.
- Keep controllers thin; integration tests around controllers should usually verify controller and service wiring, transport mapping, or validation flow rather than business logic duplication.
- Use Zod as the source of truth for validation. When the contract under test depends on request validation, exercise the real schema-driven entrypoint instead of reasserting the same rule in multiple layers.
- Do not add DTO-only tests unless NestJS integration behavior is the reason for the test.
- Do not claim tests were run unless they were actually executed.

## NestJS Integration-Test Patterns

### Controller and service slice

```ts
import { Test } from '@nestjs/testing'
import { beforeEach, describe, expect, it, vi } from 'vitest'

describe('ExampleController', () => {
  const exampleService = {
    create: vi.fn(),
  }

  let controller: ExampleController

  beforeEach(async () => {
    vi.clearAllMocks()

    const moduleRef = await Test.createTestingModule({
      controllers: [ExampleController],
      providers: [{ provide: ExampleService, useValue: exampleService }],
    }).compile()

    controller = moduleRef.get(ExampleController)
  })

  it('delegates the request to the service and returns the result', async () => {
    const payload = { name: 'Ada' }
    exampleService.create.mockResolvedValue({ id: 'usr_1', ...payload })

    await expect(controller.create(payload as never)).resolves.toEqual({
      id: 'usr_1',
      name: 'Ada',
    })

    expect(exampleService.create).toHaveBeenCalledWith(payload)
  })
})
```

### Service with real internal collaborator and mocked infrastructure edge

```ts
import { Test } from '@nestjs/testing'
import { beforeEach, describe, expect, it, vi } from 'vitest'

describe('ExampleService integration', () => {
  const prisma = {
    user: {
      findUnique: vi.fn(),
    },
  }

  let service: ExampleService

  beforeEach(async () => {
    vi.clearAllMocks()

    const moduleRef = await Test.createTestingModule({
      providers: [
        ExampleMapper,
        ExampleService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile()

    service = moduleRef.get(ExampleService)
  })

  it('maps repository data through the real mapper', async () => {
    prisma.user.findUnique.mockResolvedValue({
      id: 'usr_1',
      fullName: 'Ada Lovelace',
    })

    await expect(service.load('usr_1')).resolves.toEqual({
      id: 'usr_1',
      name: 'Ada Lovelace',
    })
  })
})
```

## Heuristics

- Keep the integration slice intentional: real internal collaborators, mocked external edges.
- Cover the main success path and the smallest failure path that protects the contract.
- Do not re-test every branch already covered by isolated unit tests unless the interaction itself is risky.
- Prefer explicit module setup over hidden shared helpers when there are only a few providers.
- Escalate to e2e when you need request routing, global middleware, guards, pipes, filters, or a fully bootstrapped app.
