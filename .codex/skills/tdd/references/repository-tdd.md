# Repository TDD Reference

## Goal

Use red-green-refactor without drifting from this repository's NestJS and Vitest conventions.

## Commands

- Unit and integration default suite: `npm test`
- E2E suite: `npm run test:e2e`
- Watch mode during iteration: `npm run test:watch`
- Coverage when needed after the main loop: `npm run test:cov`
- Narrow unit target: `npx vitest run path/to/file.spec.ts`
- Narrow integration target: `npx vitest run path/to/file.integration-spec.ts`
- Narrow e2e target: `npx vitest run --config ./vitest.config.e2e.ts path/to/file.e2e-spec.ts`

## Recommended TDD Loop

1. Read the target behavior and identify the smallest observable outcome.
2. Choose unit, integration, or e2e before editing production code.
3. Write one failing test near the code or in `test/` for e2e.
4. Run the narrowest command and confirm it fails for the expected reason.
5. Change production code with the smallest diff.
6. Re-run the same command until it passes.
7. Refactor while the same command remains green.
8. Broaden the run scope only after the local loop is stable.

## Repository-Specific Heuristics

- Default to unit tests for service-owned business logic.
- Use integration tests when controller, service, provider, schema, or persistence boundaries need to work together.
- Use e2e tests for real request and response flows, auth behavior, and global NestJS wiring.
- Keep controllers thin and business logic in services.
- Use Zod as the source of truth; do not duplicate the same validation assertions across every test layer.
- Preserve file placement conventions already established in the project.

## Red-Phase Checks

- The test should fail before production code changes.
- The failure should point at the intended missing behavior, not at broken setup.
- If the failure is environmental, fix the harness before proceeding.
- If the test is hard to express, the design may be too coupled; simplify the seam first.

## Green-Phase Checks

- Add only enough code to satisfy the current test.
- Do not broaden scope to future cases unless the current test forces it.
- Prefer explicit data and narrow mocks.
- Keep the implementation aligned with NestJS module, controller, service, schema, and DTO patterns from `AGENTS.md`.

## Refactor-Phase Checks

- Refactor names, duplication, extraction, or structure only with green tests.
- Re-run the narrow command after each meaningful refactor.
- Run a broader suite when the change touches shared utilities or cross-feature code.
- Stop refactoring when the next improvement no longer pays for its risk.

## Coordination With Existing Skills

- Use `vitest-unit-tests` when the chosen loop is unit-level.
- Use `vitest-integration-tests` when the chosen loop is integration-level.
- Use `vitest-e2e-tests` when the chosen loop is e2e-level.
- Use this `tdd` skill to control sequence and discipline, and the Vitest skills to control layer-specific mechanics.

## Reporting Expectations

- Say which test was written first.
- Say which command proved the red step.
- Say what minimal implementation made it green.
- Say what, if anything, was refactored afterward.
- Say what risk remains if the loop stopped before broader coverage.
