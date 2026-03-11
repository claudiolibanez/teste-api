---
name: tdd
description: Drive code changes through a disciplined test-driven development workflow in NestJS and TypeScript codebases. Use when Codex should implement a change with red-green-refactor, write the test before the production code, choose the correct test level among unit, integration, and e2e, keep each step small and verifiable, and report what failed first, what was changed to pass, and what was refactored safely.
---

# TDD

## Overview

Implement changes through short red-green-refactor loops. Start from the behavior that should fail, choose the smallest correct test level, make the smallest production change that turns the test green, then refactor only while the suite stays green.

## Workflow

1. Clarify the behavior or regression that should be protected.
2. Choose the smallest sufficient test level before touching production code.
3. Write one failing test that captures the next observable behavior.
4. Run the narrowest command that proves the test is red for the expected reason.
5. Change production code with the smallest diff that makes the test pass.
6. Re-run the same narrow command until it turns green.
7. Refactor names, duplication, and structure only while the relevant suite remains green.
8. Repeat with the next behavior instead of batching multiple scenarios into one jump.
9. Report the red step, the green step, the refactor step, and any remaining gaps.

## Test-Level Selection

- Choose unit tests when one class, helper, guard, pipe, or schema-owned behavior is enough.
- Choose integration tests when the contract spans multiple internal collaborators.
- Choose e2e tests when the HTTP boundary or full application wiring is the real contract.
- Read `../vitest-unit-tests/SKILL.md` for unit-test execution details.
- Read `../vitest-integration-tests/SKILL.md` for integration-test execution details.
- Read `../vitest-e2e-tests/SKILL.md` for e2e-test execution details.
- Do not escalate the test level just because implementation feels easier there.

## Red Guidance

- Write the smallest failing test that proves the behavior is missing or broken.
- Fail for the right reason: wrong output, missing branch, incorrect status, absent side effect, or broken contract.
- Avoid writing several failing tests before running any of them.
- Prefer one concrete scenario over abstract scaffolding.

## Green Guidance

- Make the simplest code change that satisfies the current failing test.
- Avoid preemptive abstractions during the green step.
- Keep controllers thin and business logic in services, following repository conventions.
- Reuse existing schemas, DTO patterns, and NestJS module structure instead of inventing new layers.

## Refactor Guidance

- Refactor only after the targeted test is green.
- Remove duplication, clarify names, and improve structure without changing behavior.
- Re-run the narrow test command after each meaningful refactor step.
- Expand to a slightly broader suite only when the local change could affect nearby behavior.

## Decision Rules

- Prefer several small TDD loops over one large speculative implementation.
- Avoid asserting implementation trivia when an observable contract is enough.
- Keep mocks minimal and intentional.
- Preserve repository conventions for NestJS modules, Zod schemas, DTO generation, and Vitest naming.
- State clearly when true TDD was not possible, for example when the repository already contains a large unfinished implementation.

## Reference Files

- Read `references/repository-tdd.md` for repository-specific TDD commands, heuristics, and coordination with the Vitest skills.

## Output Expectations

- Create or update only the files needed for the current TDD slice.
- Keep each step explainable as red, green, or refactor.
- State clearly which test command was run and whether it failed first for the expected reason.
