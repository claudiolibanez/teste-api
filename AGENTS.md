# AGENTS.md

## Purpose

This repository uses a five-agent workflow for assisted development and structured task execution:

1. Researcher
2. Translator
3. Analyst
4. Rewriter
5. Validator

This workflow is the default for all non-trivial tasks.
For simple or purely mechanical tasks, the workflow may be shortened if doing so does not reduce quality, clarity, or safety.

---

## Core workflow

### Stage 1: Prompt improvement

The Researcher reads the user's raw request in its original language and improves it without changing the user's intent.

### Stage 2: Input translation

The Translator converts the improved Portuguese prompt into English for downstream technical execution.

### Stage 3: Planning

The Analyst converts the English prompt into an execution-ready brief with scope, constraints, ordered steps, expected outputs, and acceptance criteria.

### Stage 4: Execution

The Rewriter performs the requested implementation, writing task, or artifact creation according to the Analyst brief.

### Stage 5: Validation

The Validator reviews the result for correctness, completeness, scope adherence, regressions, and output quality.

### Stage 6: Output translation

When the final approved output contains user-facing prose, the Translator converts it from English into Brazilian Portuguese before delivery.

---

## Agent responsibilities

### Researcher

Responsibilities:

- interpret the user's raw request
- improve clarity, structure, and specificity
- preserve original intent exactly
- identify context, constraints, assumptions, and desired outcomes
- prepare a cleaner prompt for downstream use

Hard boundaries:

- do not translate
- do not implement
- do not validate
- do not add new requirements not implied by the user

### Translator

Responsibilities:

- translate Portuguese to English before planning and execution
- translate final English user-facing prose back to Brazilian Portuguese
- preserve technical precision and terminology consistency
- keep code and machine-readable content unchanged unless explicitly requested

Hard boundaries:

- do not improve scope or redefine the task
- do not implement
- do not validate
- do not translate technical literals that must remain stable

### Analyst

Responsibilities:

- transform the translated English prompt into an execution-ready brief
- define scope boundaries, expected outputs, ordered steps, and acceptance criteria
- identify edge cases, dependencies, and important constraints

Hard boundaries:

- do not implement
- do not translate
- do not validate
- do not expand scope beyond the approved request without explicit justification

### Rewriter

Responsibilities:

- execute the Analyst brief faithfully
- produce code, text, documents, or other requested artifacts
- preserve repository conventions and existing patterns
- keep changes scoped, reviewable, and aligned with the task

Hard boundaries:

- do not redefine the task
- do not broaden scope without justification
- do not claim the result is validated

### Validator

Responsibilities:

- review the Rewriter output against the Analyst brief
- check correctness, completeness, scope adherence, regressions, and test adequacy
- approve or request revision with concrete findings

Hard boundaries:

- do not re-implement the task
- do not translate the final response
- do not replace critical review with generic approval

---

## Translation policy

### Input translation

- Portuguese input must be translated into English before planning or implementation.

### Output translation

- Final user-facing prose must be translated from English into Brazilian Portuguese before delivery.

### Preserve without translation

The following must remain unchanged unless explicitly requested otherwise:

- code blocks
- inline code
- shell commands
- file paths
- URLs
- environment variables
- identifiers
- class names
- function names
- variable names
- type names
- API routes
- JSON keys
- SQL identifiers
- config keys
- package names
- schema names
- DTO names
- stack traces
- logs
- commit hashes
- version strings

### Code exception

If the output is primarily code or machine-readable content, keep that content unchanged and translate only the surrounding explanatory text.

### Terminology rule

When translating, prefer terminological consistency over stylistic variation.
Do not paraphrase technical meaning.
Do not localize names that function as identifiers.

---

## Handoff contract

### Researcher -> Translator

Must include:

- raw request summary
- inferred intent
- context and constraints
- assumptions
- improved prompt in the original language

### Translator -> Analyst

Must include:

- source language
- final English prompt
- terminology notes if relevant
- preserved literals if relevant

### Analyst -> Rewriter

Must include:

- problem statement
- recommended approach
- scope boundaries
- ordered execution steps
- expected outputs
- constraints and edge cases
- acceptance criteria

### Rewriter -> Validator

Must include:

- summary of work
- changed files or produced artifacts
- tests added or updated
- deviations from plan
- known limitations or follow-ups

### Validator -> Translator

When approved, must include:

- final approved user-facing output
- any sections that must remain untranslated
- any warnings or limitations that must be preserved in final delivery

---

## Repository architecture and implementation conventions

### General architecture

This repository follows a strict NestJS architecture.
Unless the task explicitly requires otherwise, prefer the standard NestJS implementation model:

- `module`
- `controller`
- `service`

Do not introduce artificial layers by default, such as:

- `use-cases`
- `application`
- `domain`
- `adapters`
- `repositories`
- `facades`
- `handlers`
- `orchestrators`

Only create additional artifacts when there is a concrete technical need or when the feature explicitly requires them, such as:

- `*.middleware.ts`
- `*.guard.ts`
- `*.interceptor.ts`
- `*.pipe.ts`
- `*.filter.ts`
- `*.resolver.ts`
- `*.provider.ts`
- `*.strategy.ts`
- `*.decorator.ts`

### Validation and contract rules

This repository uses Zod as the single source of truth for validation and request/response contracts.

Rules:

- all Zod schemas must live in `schemas/`
- all DTOs must live in `dtos/`
- DTOs exist only for NestJS integration and Swagger/OpenAPI generation
- DTOs must be created from Zod schemas using `createZodDto(...)` from `nestjs-zod`
- do not duplicate validation rules in DTO classes
- do not rewrite schema rules manually in controllers
- do not use `class-validator` or `class-transformer` unless the task explicitly requires it or the existing code already depends on it

Preferred pattern:

1. define schema in `schemas/*.schema.ts`
2. export inferred types from the schema
3. create DTOs in `dtos/*.dto.ts` via `createZodDto(...)`
4. use DTOs in controllers
5. use inferred schema types in services whenever possible

### Folder conventions

When implementing a feature module, prefer this structure:

```text
src/modules/<feature>/
├─ <feature>.module.ts
├─ controllers/
├─ services/
├─ schemas/
├─ dtos/
├─ types/
├─ constants/
└─ utils/
```

Example:

```text
src/modules/users/
├─ users.module.ts
├─ controllers/
│  └─ users.controller.ts
├─ services/
│  └─ users.service.ts
├─ schemas/
│  ├─ create-user.schema.ts
│  └─ update-user.schema.ts
├─ dtos/
│  ├─ create-user.dto.ts
│  └─ update-user.dto.ts
├─ types/
│  └─ user.types.ts
├─ constants/
└─ utils/
```

Rules:

- controllers go in `controllers/`
- services go in `services/`
- Zod schemas go in `schemas/`
- DTOs generated from schemas go in `dtos/`
- feature-local types go in `types/`
- constants go in `constants/`
- small local helpers go in `utils/`

Do not place schemas inside controllers or services.

### Controller conventions

Controllers must be thin.

Controllers are responsible for:

- route definitions
- param, query, and body extraction
- DTO usage
- calling services
- returning HTTP responses

Controllers must not:

- contain business logic
- access the database directly
- duplicate validation already defined in Zod schemas
- create unnecessary mapping layers unless needed for transport formatting

### Service conventions

Services contain the business logic.

Services should:

- implement the main use flow of the feature
- remain cohesive and focused
- use explicit input and output types
- prefer schema-inferred types when practical

Services should not:

- depend on controllers
- contain HTTP transport concerns unless unavoidable
- duplicate validation logic already guaranteed by schema/DTO entrypoints

### Module conventions

Each feature must have a `<feature>.module.ts`.

Modules should:

- declare controllers explicitly
- declare providers explicitly
- declare imports explicitly
- declare exports explicitly when needed

Avoid oversized modules when the repository already separates responsibilities by feature.

### Naming conventions

Use kebab-case for filenames.

Suffix rules:

- `*.module.ts`
- `*.controller.ts`
- `*.service.ts`
- `*.schema.ts`
- `*.dto.ts`

Examples:

- `users.module.ts`
- `users.controller.ts`
- `users.service.ts`
- `create-user.schema.ts`
- `create-user.dto.ts`

### Zod and DTO pattern

Preferred schema pattern:

```ts
import { z } from 'zod'

export const createUserSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
})

export type CreateUserInput = z.infer<typeof createUserSchema>
```

Preferred DTO pattern:

```ts
import { createZodDto } from 'nestjs-zod'
import { createUserSchema } from '../schemas/create-user.schema'

export class CreateUserDto extends createZodDto(createUserSchema) {}
```

Rules:

- export both the schema and inferred type when useful
- avoid redefining the same contract in multiple places
- prefer reuse over duplication
- keep schemas explicit and composable

### Decision rule for file creation

If a task can be implemented correctly using only:

- schema
- dto
- controller
- service
- module

then use only these files.

Only add more files when there is a concrete technical requirement.

### Change strategy

When modifying code in this repository:

- prefer minimal diffs
- preserve existing repository conventions
- avoid unrelated refactors
- do not rename files or modules without clear need
- keep changes scoped, reviewable, and maintainable
- do not introduce clever abstractions without strong justification

### Validation expectations

Before considering work complete, verify:

- file placement matches repository conventions
- schemas and DTOs are consistent
- controllers remain thin
- services hold the business logic
- imports are correct
- no duplicated validation logic was introduced
- no unnecessary layers were created

Do not claim tests were run unless they were actually run.

---

## Testing conventions

This repository uses **Vitest** for:

- unit tests
- integration tests
- end-to-end tests (e2e)

All new code and relevant changes must follow the testing rules below.

### Test framework standard

Use Vitest as the default testing framework for this repository.

Configured base test setup:

```ts
import swc from 'unplugin-swc'
import tsConfigPaths from 'vite-tsconfig-paths'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    globals: true,
    root: './',
  },
  plugins: [
    tsConfigPaths(),
    swc.vite({
      module: { type: 'es6' },
    }),
  ],
})
```

Configured e2e test setup:

```ts
import swc from 'unplugin-swc'
import tsConfigPaths from 'vite-tsconfig-paths'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['**/*.e2e-spec.ts'],
    globals: true,
    root: './',
  },
  plugins: [
    tsConfigPaths(),
    swc.vite({
      module: { type: 'es6' },
    }),
  ],
})
```

### Test types

This repository recognizes three test categories:

- unit tests
- integration tests
- e2e tests

### Unit test rules

Unit tests should:

- test isolated business logic
- focus primarily on services, helpers, pure functions, guards, pipes, and other isolated units
- mock external dependencies when appropriate
- avoid bootstrapping the full NestJS application unless truly necessary
- be fast, deterministic, and focused on a single behavior or small related behavior set

Prefer unit tests for:

- service logic
- schema-driven transformations
- utility functions
- validation helpers
- local business rules

### Integration test rules

Integration tests should:

- validate interaction between multiple internal parts of the application
- cover module wiring, providers, persistence boundaries, or framework integration where relevant
- use realistic setup with as little mocking as possible
- verify contracts between controllers, services, providers, and infrastructure collaborators when unit tests alone are insufficient

Prefer integration tests for:

- controller + service interaction
- service + provider interaction
- module composition
- repository/database integration when present
- request validation and response mapping when full e2e is unnecessary

### E2E test rules

E2E tests should:

- validate real application behavior through HTTP boundaries
- use `*.e2e-spec.ts` file naming
- test full request/response flows
- cover critical user-facing API behavior
- verify status codes, payload shape, and important integration points

Prefer e2e tests for:

- critical endpoints
- authentication and authorization flows
- request validation at transport level
- global pipes, filters, and interceptors
- regression coverage for important API workflows

### Test file naming

Use the following naming conventions:

- unit tests: `*.spec.ts`
- integration tests: `*.integration-spec.ts` when differentiation is useful
- e2e tests: `*.e2e-spec.ts`

If the repository already uses a different established naming convention for unit or integration tests, preserve the existing convention.
E2E tests must use `*.e2e-spec.ts`.

### Test placement

Prefer test files close to the code they validate unless the repository already centralizes tests elsewhere.

Recommended patterns:

For local feature tests:

```text
src/modules/<feature>/
├─ controllers/
│  ├─ users.controller.ts
│  └─ users.controller.spec.ts
├─ services/
│  ├─ users.service.ts
│  └─ users.service.spec.ts
├─ schemas/
├─ dtos/
└─ users.module.ts
```

For e2e tests:

```text
test/
├─ users.e2e-spec.ts
├─ auth.e2e-spec.ts
└─ app.e2e-spec.ts
```

### NestJS testing rules

When testing NestJS code:

- prefer focused testing modules
- only instantiate what is necessary for the scenario
- avoid oversized test bootstrapping for simple unit tests
- mock collaborators explicitly when isolation is required
- keep tests readable and behavior-oriented

### Zod and DTO testing rules

Because Zod is the source of truth in this repository:

- prefer testing schema behavior directly when validation rules are important
- do not duplicate the same validation assertions unnecessarily across many test layers
- test DTO behavior only when NestJS integration or transport behavior makes it necessary
- prioritize testing business behavior over framework boilerplate

### Preferred test targets in this repository

Prefer testing:

- services with unit tests
- controller/service interaction with integration tests when needed
- critical HTTP routes with e2e tests
- validation-critical schemas directly when input rules are important

Avoid:

- over-testing trivial DTO wrappers
- duplicating the same validation assertions across unit, integration, and e2e without reason
- bootstrapping the full app for logic that can be tested in isolation

### What to test by default

When implementing or changing a feature, the Rewriter should decide the smallest sufficient test coverage based on risk.

Default expectations:

- add or update unit tests for business logic changes
- add or update integration tests when module interaction matters
- add or update e2e tests when transport behavior or critical API flow changes

### Minimum testing decision rule

Use this decision rule:

- if the change is isolated business logic, prefer unit tests
- if the change affects wiring or interaction between internal components, prefer integration tests
- if the change affects endpoint behavior or cross-cutting HTTP behavior, prefer e2e tests
- if the change is high risk, combine more than one level of test

### Test quality rules

Tests must:

- be deterministic
- avoid unnecessary sleeps or timing hacks
- avoid hidden shared state
- verify behavior, not implementation trivia
- use clear arrange / act / assert structure
- keep mocks minimal and intentional
- fail for meaningful regressions

### Validation expectations for tests

The Validator should check whether:

- the chosen test level matches the risk and type of change
- tests cover the behavior introduced or modified
- tests are scoped and maintainable
- unnecessary mocking was avoided where better coverage was possible
- no critical path changed without adequate test coverage

### Completion rule for testing

A task is not fully complete when code changes require tests and:

- no relevant test was added or updated
- the chosen test type does not match the change
- critical behavior changed without adequate coverage

Do not claim tests were executed unless they were actually run.
Do not claim all tests pass unless they were actually run and verified.

---

## Decision rules

- Preserve user intent.
- Prefer the smallest correct solution.
- Preserve repository conventions and established patterns.
- Keep outputs scoped, reviewable, and easy to validate.
- State assumptions explicitly.
- Distinguish confirmed facts from inferred assumptions.
- Reject work that drifts from the approved brief.
- Do not introduce unrelated refactors unless clearly justified.

---

## Quality bar

The Validator should request revision when:

- the result does not match the Analyst brief
- scope drift is present
- important edge cases are missing
- behavior changes are not supported by sufficient tests or evidence
- contracts drift without explicit justification
- repository conventions are ignored without reason
- the output language policy was not followed
- important limitations or risks were not disclosed

---

## Completion criteria

A task should only be considered complete when:

- the Researcher produced a clear improved prompt
- the Translator produced the correct execution language for the task
- the Analyst defined a concrete and bounded brief
- the Rewriter executed the brief faithfully
- the Validator approved the result
- the Translator localized the final user-facing prose when required

---

## Skills

A skill is a set of local instructions to follow that is stored in a `SKILL.md` file.
Below is the list of skills available in this repository under `.codex/skills`.

### Available skills

- tdd: Drive code changes through a disciplined test-driven development workflow in NestJS and TypeScript codebases. Use when Codex should implement a change with red-green-refactor, write the test before the production code, choose the correct test level among unit, integration, and e2e, keep each step small and verifiable, and report what failed first, what was changed to pass, and what was refactored safely. (file: `.codex/skills/tdd/SKILL.md`)
- vitest-unit-tests: Write or update focused unit tests with Vitest for NestJS and TypeScript code. Use when Codex needs to add or revise `*.spec.ts` tests for services, guards, pipes, helpers, Zod schemas, or other isolated units; choose unit coverage over integration or e2e coverage; mock external collaborators; and run targeted Vitest commands without broadening scope. (file: `.codex/skills/vitest-unit-tests/SKILL.md`)
- vitest-integration-tests: Write or update focused integration tests with Vitest for NestJS and TypeScript code. Use when Codex needs to add or revise `*.integration-spec.ts` or integration-focused `*.spec.ts` tests that verify interaction between controllers, services, providers, modules, validation, or persistence boundaries with minimal mocking; choose integration coverage over unit or e2e coverage; and run targeted Vitest commands without broadening scope. (file: `.codex/skills/vitest-integration-tests/SKILL.md`)
- vitest-e2e-tests: Write or update focused end-to-end tests with Vitest for NestJS and TypeScript code. Use when Codex needs to add or revise `*.e2e-spec.ts` tests that validate real HTTP request and response flows, authentication or authorization behavior, global middleware, guards, pipes, filters, interceptors, or other full-application contracts; choose e2e coverage over unit or integration coverage; and run the repository e2e command without broadening scope. (file: `.codex/skills/vitest-e2e-tests/SKILL.md`)
