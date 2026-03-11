---
name: vitest-unit-tests
description: Write or update focused unit tests with Vitest for NestJS and TypeScript code. Use when Codex needs to add or revise `*.spec.ts` tests for services, guards, pipes, helpers, Zod schemas, or other isolated units; choose unit coverage over integration or e2e coverage; mock external collaborators; and run targeted Vitest commands without broadening scope.
---

# Vitest Unit Tests

## Overview

Write small, behavior-oriented `*.spec.ts` tests for isolated units in NestJS and TypeScript codebases that use Vitest. Prefer the smallest sufficient coverage, keep mocks intentional, and avoid full application bootstrap unless the unit genuinely depends on Nest testing utilities.

## Workflow

1. Confirm that the request really calls for unit coverage instead of integration or e2e coverage.
2. Read the target file and nearby collaborators before writing tests.
3. Check for existing test conventions in adjacent files before introducing a new pattern.
4. Identify the observable behaviors to cover, not the implementation trivia.
5. Mock only external collaborators, side effects, framework boundaries, and non-deterministic inputs.
6. Add or update the nearest `*.spec.ts` file using clear arrange / act / assert structure.
7. Run the narrowest relevant Vitest command first.
8. Report what was covered, what was mocked, and any residual risk.

## Decision Rules

- Prefer unit tests for services, helpers, guards, pipes, schema transforms, and local business rules.
- Avoid unit tests for transport behavior that should be validated through integration or e2e tests.
- Avoid duplicating schema validation assertions across many layers when the schema is already the source of truth.
- Keep tests close to the code under test unless the repository already centralizes them elsewhere.
- Use `*.spec.ts` for unit tests.
- Fail tests for meaningful regressions, not for refactors that preserve behavior.

## NestJS Guidance

- Instantiate plain classes directly when possible.
- Use `@nestjs/testing` only when constructor wiring or framework-provided collaborators matter.
- Mock provider methods with `vi.fn()`.
- Reset mock state between tests when shared setup would otherwise leak state.
- Prefer explicit inputs and outputs over deep framework bootstrapping.

## Vitest Guidance

- Use `describe`, `it`, `expect`, `beforeEach`, and `vi` from Vitest.
- Prefer targeted spies and mocks over module-wide mocking unless the dependency shape requires it.
- Keep one behavior per test unless grouping tightly related assertions improves clarity.
- Use fake timers only when time-based behavior is part of the unit under test.

## Reference Files

- Read `references/repository-testing.md` for repository-specific commands, placement rules, and NestJS/Vitest patterns.

## Output Expectations

- Create or update only the files needed for the requested unit coverage.
- Keep surrounding prose concise and preserve code, commands, file paths, identifiers, and literals unchanged.
- State clearly whether the tests were executed and which command was used.
