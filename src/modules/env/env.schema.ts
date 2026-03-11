import { z } from 'zod'

export const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'staging', 'production'])
    .default('development'),

  PORT: z.coerce.number().int().positive().default(3333),

  APP_NAME: z.string().min(1).default('IRUS Bank API'),
  APP_DESCRIPTION: z
    .string()
    .min(1)
    .default('API oficial do sistema de internet banking IRUS Bank.'),
  APP_VERSION: z.string().min(1).default('1.0.0'),
  API_PREFIX: z.string().min(1).default('api'),

  JWT_PUBLIC_KEY: z.string().min(1).default('ZGV2LXB1YmxpYy1rZXk='),
  JWT_PRIVATE_KEY: z.string().min(1).default('ZGV2LXByaXZhdGUta2V5'),
  AUTH_ACCESS_TOKEN_EXPIRES_IN: z.string().min(2).default('15m'),
  AUTH_RESET_PASSWORD_TOKEN_TTL_MINUTES: z.coerce
    .number()
    .int()
    .positive()
    .default(30),
  AUTH_VERIFY_EMAIL_TOKEN_TTL_MINUTES: z.coerce
    .number()
    .int()
    .positive()
    .default(60),

  TENANCY_ROOT_DOMAIN: z.string().min(1).default('localhost'),
  TENANCY_RESERVED_SUBDOMAINS: z
    .string()
    .min(1)
    .default('backoffice,admin,support,www,api'),
  TENANCY_CACHE_TTL_MS: z.coerce.number().int().positive().default(60_000),
  TENANCY_TRUST_PROXY: z.coerce.boolean().default(false),

  LOG_ENABLED: z.coerce.boolean().default(true),
  LOG_PRETTY: z.coerce.boolean().default(true),
  LOG_LEVEL: z
    .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
    .default('info'),

  RATE_LIMIT_TTL_SECONDS: z.coerce.number().int().positive().default(60),
  RATE_LIMIT_LIMIT: z.coerce.number().int().positive().default(100),

  HEALTHCHECK_TIMEOUT_MS: z.coerce.number().int().positive().default(1500),

  DATABASE_URL: z.string().startsWith('postgres://', {
    message: 'DATABASE_URL must start with postgres',
  }),

  POSTGRES_DB: z.string().min(1).default('platform'),
  POSTGRES_USER: z.string().min(1).default('platform'),
  POSTGRES_PASSWORD: z.string().min(1).default('platform'),
  POSTGRES_PORT: z.coerce.number().int().positive().default(5432),

  REDIS_HOST: z.string().min(1).default('localhost'),
  REDIS_PORT: z.coerce.number().int().positive().default(6379),
  REDIS_PASSWORD: z.string().min(1).default('platform'),
  REDIS_CACHE_TTL_SECONDS: z.coerce.number().int().positive().default(60),
  CACHE_PROVIDER: z.enum(['radis']).default('radis'),

  MESSAGE_BROKER_PROVIDER: z.enum(['rabbitmq']).default('rabbitmq'),

  RABBITMQ_USER: z.string().min(1).default('guest'),
  RABBITMQ_PASS: z.string().min(1).default('guest'),
  RABBITMQ_HOST: z.string().min(1).default('localhost'),
  RABBITMQ_PORT: z.coerce.number().int().positive().default(5672),
  RABBITMQ_UI_PORT: z.coerce.number().int().positive().default(15672),
  RABBITMQ_EVENTS_QUEUE: z.string().min(1).default('domain.events'),
  RABBITMQ_DLX_NAME: z.string().min(1).default('domain.events.dlx'),
  RABBITMQ_DLQ_NAME: z.string().min(1).default('domain.events.dlq'),
  RABBITMQ_CONSUMER_ENABLED: z.coerce.boolean().default(true),
  RABBITMQ_CONSUMER_PREFETCH: z.coerce.number().int().positive().default(20),
  RABBITMQ_CONSUMER_MAX_RETRIES: z.coerce.number().int().min(0).default(3),
  RABBITMQ_CONSUMER_RETRY_DELAY_MS: z.coerce.number().int().min(0).default(250),

  MAILER_FROM_EMAIL: z.string().email().default('no-reply@irusbank.local'),
  MAILER_PROVIDER: z.preprocess(
    (value) => {
      if (value === 'logger') {
        return 'console-logger'
      }

      if (value === 'ses') {
        return 'aws-ses'
      }

      return value
    },
    z.enum(['console-logger', 'aws-ses']).default('console-logger'),
  ),
  MAILER_SES_REGION: z.string().min(1).default('us-east-1'),
  MAILER_SES_CONFIGURATION_SET: z.preprocess(
    (value) =>
      typeof value === 'string' && value.trim() === '' ? undefined : value,
    z.string().min(1).optional(),
  ),
  MAILER_SES_ENDPOINT: z.preprocess(
    (value) =>
      typeof value === 'string' && value.trim() === '' ? undefined : value,
    z.string().url().optional(),
  ),

  IDEMPOTENCY_PROVIDER: z.enum(['cache']).default('cache'),
  IDEMPOTENCY_KEY_PREFIX: z.string().min(1).default('idempotency'),
  IDEMPOTENCY_IN_PROGRESS_TTL_SECONDS: z.coerce
    .number()
    .int()
    .positive()
    .default(30),
  IDEMPOTENCY_COMPLETED_TTL_SECONDS: z.coerce
    .number()
    .int()
    .positive()
    .default(86_400),
  IDEMPOTENCY_FAILED_TTL_SECONDS: z.coerce
    .number()
    .int()
    .positive()
    .default(300),

  STORAGE_PROVIDER: z.enum(['disk', 's3']).default('disk'),
  STORAGE_DISK_DIR: z.string().min(1).default('upload'),
  STORAGE_S3_REGION: z.string().min(1).default('us-east-1'),
  STORAGE_S3_BUCKET: z.preprocess(
    (value) =>
      typeof value === 'string' && value.trim() === '' ? undefined : value,
    z.string().min(1).optional(),
  ),
  STORAGE_S3_ENDPOINT: z.preprocess(
    (value) =>
      typeof value === 'string' && value.trim() === '' ? undefined : value,
    z.string().url().optional(),
  ),
  STORAGE_S3_FORCE_PATH_STYLE: z.coerce.boolean().default(false),
  STORAGE_S3_ACCESS_KEY_ID: z.preprocess(
    (value) =>
      typeof value === 'string' && value.trim() === '' ? undefined : value,
    z.string().min(1).optional(),
  ),
  STORAGE_S3_SECRET_ACCESS_KEY: z.preprocess(
    (value) =>
      typeof value === 'string' && value.trim() === '' ? undefined : value,
    z.string().min(1).optional(),
  ),
  STORAGE_S3_SESSION_TOKEN: z.preprocess(
    (value) =>
      typeof value === 'string' && value.trim() === '' ? undefined : value,
    z.string().min(1).optional(),
  ),
  STORAGE_S3_PUBLIC_BASE_URL: z.preprocess(
    (value) =>
      typeof value === 'string' && value.trim() === '' ? undefined : value,
    z.string().url().optional(),
  ),

  SWAGGER_ENABLED: z.coerce.boolean().default(false),
  SWAGGER_PATH: z.string().min(1).default('docs'),
  SWAGGER_SERVER_BACKOFFICE_URL: z
    .string()
    .url()
    .default('http://backoffice.localhost:3333'),
  SWAGGER_SERVER_BACKOFFICE_DESCRIPTION: z
    .string()
    .min(1)
    .default('Backoffice local'),
  SWAGGER_SERVER_TENANT_DEMO_URL: z
    .string()
    .url()
    .default('http://demo.localhost:3333'),
  SWAGGER_SERVER_TENANT_DEMO_DESCRIPTION: z
    .string()
    .min(1)
    .default('Tenant demo local'),
  SWAGGER_TERMS_OF_SERVICE_URL: z
    .string()
    .default('https://irusbank.com/terms'),
  SWAGGER_CONTACT_NAME: z.string().min(1).default('IRUS Bank Engineering'),
  SWAGGER_CONTACT_URL: z.string().url().default('https://irusbank.com'),
  SWAGGER_CONTACT_EMAIL: z.string().email().default('engineering@irusbank.com'),
  SWAGGER_LICENSE_NAME: z.string().min(1).default('Proprietary'),
  SWAGGER_LICENSE_URL: z.string().url().default('https://irusbank.com/license'),
  SWAGGER_EXTERNAL_DOCS_DESCRIPTION: z
    .string()
    .min(1)
    .default('Referência técnica e guias de integração do IRUS Bank'),
  SWAGGER_EXTERNAL_DOCS_URL: z
    .string()
    .url()
    .default('https://irusbank.com/docs'),
})

export type Env = z.infer<typeof envSchema>
