---
name: vitest-integration-tests
description: Write or update focused integration tests with Vitest for NestJS and TypeScript code. Use when Codex needs to add or revise `*.integration-spec.ts` or integration-focused `*.spec.ts` tests that verify interaction between controllers, services, providers, modules, validation, or persistence boundaries with minimal mocking; choose integration coverage over unit or e2e coverage; and run targeted Vitest commands without broadening scope.
---

# Vitest Integration Tests

## Overview

Write behavior-oriented integration tests for NestJS and TypeScript codebases that use Vitest. Verify how internal pieces work together, keep mocking narrow, and avoid turning integration coverage into full e2e coverage unless the HTTP boundary itself is the behavior under test.

## Workflow

1. Confirm that the request really calls for integration coverage instead of unit or e2e coverage.
2. Read the target files and the collaborating internal components before writing tests.
3. Check nearby test naming and placement before introducing a new pattern.
4. Identify the contract between components that should stay stable across refactors.
5. Build the smallest realistic test harness that exercises that contract.
6. Mock only external infrastructure and non-deterministic boundaries that are outside the integration slice.
7. Add or update the nearest `*.integration-spec.ts` file, or preserve an existing local naming convention if the repository already established one.
8. Run the narrowest relevant Vitest command first.
9. Report what components were exercised together, what was mocked, and any remaining gaps.

## Decision Rules

- Prefer integration tests for controller and service interaction, service and provider interaction, module wiring, schema-to-service flows, and persistence boundaries when unit tests alone are too narrow.
- Prefer unit tests when the behavior belongs to one isolated class or function.
- Prefer e2e tests when the HTTP boundary, global pipes, guards, interceptors, or full application wiring is the real contract.
- Use `*.integration-spec.ts` when differentiation is useful; if the repository already uses `*.spec.ts` for integration tests in a specific area, preserve that local convention.
- Keep tests close to the code under test unless the repository already centralizes them elsewhere.
- Fail tests for meaningful contract regressions, not for harmless refactors inside the integration slice.

## NestJS Guidance

- Use `@nestjs/testing` to compose the smallest realistic testing module for the integration slice.
- Wire real internal providers together when their interaction is what the test is validating.
- Mock only infrastructure edges such as database, queue, cache, mail, storage, clock, randomness, and external HTTP clients.
- Avoid bootstrapping the full Nest application unless application-level behavior is essential to the test.
- Reset mock state and rebuild module state when leaked state could hide regressions.

## Vitest Guidance

- Use `describe`, `it`, `expect`, `beforeEach`, `afterEach`, and `vi` from Vitest as needed.
- Prefer explicit provider stubs and focused spies over broad module mocking.
- Keep one integration contract per test unless a small cluster of assertions expresses one behavior.
- Use async expectations for failure paths that cross multiple collaborators.

## Reference Files

- Read `references/repository-integration-testing.md` for repository-specific commands, naming, placement, and NestJS/Vitest integration patterns.

## Output Expectations

- Create or update only the files needed for the requested integration coverage.
- Keep surrounding prose concise and preserve code, commands, file paths, identifiers, and literals unchanged.
- State clearly whether the tests were executed and which command was used.
