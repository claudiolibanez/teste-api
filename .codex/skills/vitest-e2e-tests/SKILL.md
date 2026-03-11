---
name: vitest-e2e-tests
description: Write or update focused end-to-end tests with Vitest for NestJS and TypeScript code. Use when Codex needs to add or revise `*.e2e-spec.ts` tests that validate real HTTP request and response flows, authentication or authorization behavior, global middleware, guards, pipes, filters, interceptors, or other full-application contracts; choose e2e coverage over unit or integration coverage; and run the repository e2e command without broadening scope.
---

# Vitest E2E Tests

## Overview

Write focused `*.e2e-spec.ts` tests that validate real application behavior through HTTP boundaries in NestJS and TypeScript codebases using Vitest. Boot the relevant application slice, exercise real transport behavior, and keep assertions centered on status codes, response payloads, authentication, and cross-cutting framework behavior.

## Workflow

1. Confirm that the request really calls for e2e coverage instead of unit or integration coverage.
2. Identify the user-facing API contract that must be validated through the HTTP boundary.
3. Read the module wiring, controller, service, schemas, and global framework setup that affect that contract.
4. Choose the smallest realistic application bootstrap that still exercises the required global behavior.
5. Add or update the nearest `*.e2e-spec.ts` file, preferably under `test/` unless the repository already uses another established e2e location.
6. Use real request and response flows, mocking only infrastructure that cannot be exercised safely in the test environment.
7. Ensure app startup and cleanup are explicit and deterministic.
8. Run the narrowest relevant e2e command first.
9. Report what HTTP flows were covered, what infrastructure was mocked or skipped, and any residual gaps.

## Decision Rules

- Prefer e2e tests for critical endpoints, authentication and authorization flows, request validation at transport level, and global middleware, guards, pipes, interceptors, or filters.
- Prefer integration tests when the contract stays inside module or provider boundaries and the HTTP layer is not the point.
- Prefer unit tests when one class or function owns the behavior.
- Use `*.e2e-spec.ts` for e2e tests.
- Avoid asserting implementation details behind the endpoint when the observable HTTP behavior is enough.
- Keep the e2e scope realistic but narrow; one endpoint family or one critical flow is usually enough per request.

## NestJS Guidance

- Use `@nestjs/testing` to compose the application under test.
- Create a real Nest application with `createNestApplication()` when transport behavior is part of the contract.
- Call `await app.init()` before issuing requests and `await app.close()` during cleanup.
- Reuse the repository's real global setup only when that setup is part of the behavior being tested.
- Mock or stub only unsafe infrastructure edges such as external services, queues, mail, third-party APIs, or databases that are not available in the test environment.

## HTTP Guidance

- Prefer real HTTP-style assertions against the app over direct controller calls.
- Validate status code, payload shape, important headers, and side effects that are externally observable.
- Use deterministic setup data and explicit teardown so tests do not leak state.
- Prefer `supertest` for in-process HTTP assertions when it is available in the repository.
- If `supertest` is unavailable in a future environment, use a real ephemeral port plus `fetch` instead of inventing a fake transport layer.

## Reference Files

- Read `references/repository-e2e-testing.md` for repository-specific commands, naming, placement, and NestJS/Vitest e2e patterns.

## Output Expectations

- Create or update only the files needed for the requested e2e coverage.
- Keep surrounding prose concise and preserve code, commands, file paths, identifiers, and literals unchanged.
- State clearly whether the tests were executed and which command was used.
