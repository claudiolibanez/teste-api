# Plano de Testes por Módulo

## Objetivo

- Revisar todos os módulos em `src/modules`.
- Mapear lacunas de cobertura de testes unitários e e2e.
- Planejar e executar implementação incremental.
- Corrigir uso de `never`, `any`, `unknown`, `as`, `undefined` em `services` e testes, por fases.

## Matriz Atual

Legenda:

- `unit`: existe `*.service.spec.ts`
- `e2e`: existe `test/e2e/<modulo>.e2e-spec.ts`
- `status`: classificação da cobertura

| módulo          | unit | e2e     | status                                                                                 |
| --------------- | ---- | ------- | -------------------------------------------------------------------------------------- |
| accounts        | sim  | sim     | coberto, revisar gaps                                                                  |
| auth            | sim  | sim     | e2e criado nesta rodada (pendente validação fora do sandbox)                           |
| base-comissions | nao  | n/a     | falta unit                                                                             |
| base-fees       | nao  | n/a     | falta unit                                                                             |
| boleto          | sim  | sim     | coberto, revisar gaps                                                                  |
| cache           | nao  | n/a     | falta unit                                                                             |
| charges         | sim  | sim     | coberto, revisar gaps                                                                  |
| comissions      | sim  | sim     | unit/e2e criados nesta rodada (e2e pendente validação fora do sandbox)                 |
| encrypt         | n/a  | n/a     | revisao apenas                                                                         |
| env             | nao  | n/a     | falta unit                                                                             |
| fees            | sim  | sim     | unit/e2e criados nesta rodada (e2e pendente validação fora do sandbox)                 |
| hasher          | nao  | n/a     | falta unit                                                                             |
| health          | sim  | sim     | unit/e2e criados nesta rodada (e2e pendente validação fora do sandbox)                 |
| idempotency     | nao  | n/a     | falta unit                                                                             |
| logger          | nao  | n/a     | falta unit                                                                             |
| mailer          | nao  | n/a     | falta unit                                                                             |
| manager-code    | sim  | sim     | unit/e2e criados nesta rodada (e2e pendente validação fora do sandbox)                 |
| managers        | sim  | sim     | coberto, revisar gaps                                                                  |
| message-broker  | nao  | n/a     | falta unit                                                                             |
| movements       | sim  | sim     | coberto, revisar gaps                                                                  |
| onboarding      | sim  | sim     | unit/e2e criados nesta rodada (e2e pendente validação fora do sandbox)                 |
| pix-keys        | sim  | sim     | coberto, revisar gaps                                                                  |
| pricing-engine  | nao  | n/a     | falta unit                                                                             |
| prisma          | nao  | n/a     | falta unit                                                                             |
| profile         | sim  | sim     | unit/e2e criados nesta rodada (e2e pendente validação fora do sandbox)                 |
| rate-limit      | n/a  | n/a     | revisao apenas                                                                         |
| sessions        | sim  | sim     | unit/e2e criados nesta rodada (e2e pendente validação fora do sandbox)                 |
| settings        | sim  | parcial | falta e2e dedicado (`settings-legal-documents` existe, mas nao `settings.e2e-spec.ts`) |
| simulator       | sim  | sim     | coberto, revisar gaps                                                                  |
| storage         | nao  | n/a     | falta unit                                                                             |
| swagger         | nao  | n/a     | falta unit                                                                             |
| tenancy         | nao  | n/a     | falta unit                                                                             |
| tenants         | sim  | sim     | unit/e2e criados nesta rodada (e2e pendente validação fora do sandbox)                 |
| tokens          | nao  | n/a     | falta unit                                                                             |
| users           | sim  | sim     | unit/e2e criados nesta rodada (e2e pendente validação fora do sandbox)                 |
| validation      | n/a  | n/a     | revisao apenas                                                                         |
| wallets         | sim  | sim     | coberto, revisar gaps                                                                  |
| webhook         | sim  | sim     | coberto, revisar gaps                                                                  |

## Plano de Execução

### Fase 1 (prioridade alta)

- Objetivo: módulos HTTP sem e2e e sem unit, ou com lacuna relevante.
- Implementar unit + e2e em:
  - `comissions`
  - `fees`
  - `health`
  - `manager-code`
  - `onboarding`
  - `profile`
  - `sessions`
  - `tenants`
  - `users`
- Validar e2e em ambiente sem bloqueio de bind de porta:
  - `auth`

### Fase 2 (prioridade média)

- Objetivo: módulos de serviço interno sem cobertura unit.
- Implementar unit em:
  - `base-comissions`
  - `base-fees`
  - `cache`
  - `env`
  - `hasher`
  - `idempotency`
  - `logger`
  - `mailer`
  - `message-broker`
  - `pricing-engine`
  - `prisma`
  - `storage`
  - `swagger`
  - `tenancy`
  - `tokens`

### Fase 3 (gap-fill)

- Objetivo: revisar suítes existentes e cobrir branches não testados.
- Revisar e ampliar:
  - `accounts`, `boleto`, `charges`, `managers`, `movements`, `pix-keys`, `settings`, `simulator`, `wallets`, `webhook`.

## Política de Tipagem para Services e Testes

### Remover gradualmente

- `as never` em injeção de dependências nos testes.
- `any` em estados/mocks de e2e e callbacks Prisma.
- `unknown` sem narrowing imediato.
- `as` para forçar cast em payload/mocks.
- uso explícito de `undefined` quando substituível por construção de objeto tipada.

### Estratégia prática

- preferir mocks com shape explícito por método usado no cenário.
- usar helper/factory tipado para fixtures de entrada e retorno.
- manter o mínimo de refatoração fora de `services` e testes.

## Status desta rodada

- Criado `test/e2e/auth.e2e-spec.ts`.
- Criado `test/e2e/health.e2e-spec.ts`.
- Reescrito `src/modules/auth/auth.service.spec.ts` para cenários públicos (`signIn`) e sem acesso a método privado por cast.
- Criado `src/modules/health/health.service.spec.ts`.
- Criado `src/modules/manager-code/manager-code.service.spec.ts`.
- Ajuste em `src/modules/auth/auth.service.ts` para remover cast literal em `tokenType`.
- Ajuste em `src/modules/health/health.service.ts` para remover `unknown` de `normalizeError`.
- Criado `test/e2e/manager-code.e2e-spec.ts`.
- Criado `src/modules/profile/profile.service.spec.ts`.
- Criado `test/e2e/profile.e2e-spec.ts`.
- Criado `src/modules/onboarding/onboarding.service.spec.ts`.
- Criado `test/e2e/onboarding.e2e-spec.ts`.
- Criado `src/modules/sessions/sessions.service.spec.ts`.
- Criado `test/e2e/sessions.e2e-spec.ts`.
- Criado `src/modules/tenants/tenants.service.spec.ts`.
- Criado `test/e2e/tenants.e2e-spec.ts`.
- Criado `src/modules/users/users.service.spec.ts`.
- Criado `test/e2e/users.e2e-spec.ts`.
- Ajustado `src/modules/users/users.service.ts` para remover `as`, `unknown` e `undefined`.
- Criado `src/modules/fees/fees.service.spec.ts`.
- Criado `test/e2e/fees.e2e-spec.ts`.
- Ajustado `src/modules/fees/fees.service.ts` para remover uso explícito de `undefined` em construção de update/filter.
- Criado `src/modules/comissions/comissions.service.spec.ts`.
- Criado `test/e2e/comissions.e2e-spec.ts`.
- Ajustado `src/modules/comissions/comissions.service.ts` para remover uso explícito de `undefined` em construção de update/filter.
