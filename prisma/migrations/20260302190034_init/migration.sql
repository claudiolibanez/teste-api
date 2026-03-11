-- CreateEnum
CREATE TYPE "TenantStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'SUSPENDED');

-- CreateEnum
CREATE TYPE "DomainStatus" AS ENUM ('PENDING', 'VALIDATING', 'ACTIVE', 'ERROR');

-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('ADMIN', 'MANAGER', 'CLIENT');

-- CreateEnum
CREATE TYPE "UserStatus" AS ENUM ('ACTIVE', 'INACTIVE');

-- CreateEnum
CREATE TYPE "TokenType" AS ENUM ('EMAIL_VERIFICATION', 'PASSWORD_RESET', 'TWO_FACTOR', 'MAGIC_LOGIN');

-- CreateEnum
CREATE TYPE "TwoFactorMethod" AS ENUM ('TOTP', 'EMAIL_OTP', 'SMS_OTP');

-- CreateEnum
CREATE TYPE "PersonType" AS ENUM ('PERSON', 'COMPANY');

-- CreateEnum
CREATE TYPE "AccountStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'BLOCKED', 'SUSPENDED', 'CLOSED');

-- CreateEnum
CREATE TYPE "AccountOnboardingStatus" AS ENUM ('PENDING_APPROVAL', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "AccountKind" AS ENUM ('STANDARD', 'PARTNER');

-- CreateEnum
CREATE TYPE "AccountSide" AS ENUM ('DEBIT', 'CREDIT');

-- CreateEnum
CREATE TYPE "WalletKind" AS ENUM ('DEFAULT', 'RESERVE', 'CASHBACK');

-- CreateEnum
CREATE TYPE "PayMethod" AS ENUM ('PIX', 'BANK_SLIP', 'CARD', 'TED', 'DOC', 'WIRE', 'INTRALEDGER', 'INTERNAL', 'MANUAL');

-- CreateEnum
CREATE TYPE "ChargeStatus" AS ENUM ('NEW', 'ACTIVE', 'PAID', 'EXPIRED', 'CANCELED');

-- CreateEnum
CREATE TYPE "MovementType" AS ENUM ('IN', 'OUT', 'REFUND', 'ADJUST');

-- CreateEnum
CREATE TYPE "MovementStatus" AS ENUM ('PENDING', 'AUTHORIZED', 'SETTLED', 'FAILED', 'CANCELED');

-- CreateEnum
CREATE TYPE "CommissionBase" AS ENUM ('FEE', 'GROSS', 'NET');

-- CreateEnum
CREATE TYPE "PixKeyType" AS ENUM ('CPF', 'CNPJ', 'EMAIL', 'PHONE', 'RANDOM');

-- CreateEnum
CREATE TYPE "PixKeyStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'BLOCKED', 'PENDING');

-- CreateEnum
CREATE TYPE "AccountManagerCodeStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'EXPIRED', 'REVOKED');

-- CreateEnum
CREATE TYPE "PolicyApprovalStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "BankAccountType" AS ENUM ('CHECKING', 'SAVINGS', 'PAYMENT', 'SALARY');

-- CreateEnum
CREATE TYPE "TransferKind" AS ENUM ('TED', 'INTRALEDGER', 'PIX');

-- CreateEnum
CREATE TYPE "TransferStatus" AS ENUM ('PENDING', 'AUTHORIZED', 'IN_REVIEW', 'FAILED', 'CANCELED', 'SETTLED');

-- CreateEnum
CREATE TYPE "MfaEnforcement" AS ENUM ('OPTIONAL', 'REQUIRED_FOR_STAFF', 'REQUIRED_FOR_ALL');

-- CreateEnum
CREATE TYPE "AuthEventType" AS ENUM ('SIGN_IN_START', 'SIGN_IN_SUCCESS', 'SIGN_IN_FAILED', 'MFA_CHALLENGE_SENT', 'MFA_VERIFY_SUCCESS', 'MFA_VERIFY_FAILED', 'SIGN_OUT', 'DEVICE_TRUSTED', 'DEVICE_REVOKED');

-- CreateEnum
CREATE TYPE "Theme" AS ENUM ('DEFAULT');

-- CreateTable
CREATE TABLE "tenants" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "status" "TenantStatus" NOT NULL DEFAULT 'ACTIVE',
    "primary_domain_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "tenants_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tenant_domains" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "domain" TEXT NOT NULL,
    "is_primary" BOOLEAN NOT NULL DEFAULT false,
    "status" "DomainStatus" NOT NULL DEFAULT 'PENDING',
    "acm_arn" TEXT,
    "validation_dns" JSONB,
    "cf_distribution_id" TEXT,
    "cf_domain_name" TEXT,
    "error" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tenant_domains_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'CLIENT',
    "status" "UserStatus" NOT NULL DEFAULT 'ACTIVE',
    "is_verified" BOOLEAN NOT NULL DEFAULT false,
    "account_id" UUID,
    "tenant_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tokens" (
    "id" UUID NOT NULL,
    "token_hash" VARCHAR(128) NOT NULL,
    "type" "TokenType" NOT NULL,
    "payload" JSONB,
    "user_id" UUID NOT NULL,
    "session_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMP(3),
    "used_at" TIMESTAMP(3),
    "revoked_at" TIMESTAMP(3),
    "created_ip" TEXT,
    "created_user_agent" TEXT,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "last_attempt_at" TIMESTAMP(3),
    "tenant_id" UUID,

    CONSTRAINT "tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sessions" (
    "id" UUID NOT NULL,
    "token_hash" VARCHAR(128) NOT NULL,
    "user_agent" TEXT,
    "ip_address" TEXT,
    "device_name" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_seen_at" TIMESTAMP(3),
    "expires_at" TIMESTAMP(3),
    "revoked_at" TIMESTAMP(3),
    "mfa_completed_at" TIMESTAMP(3),
    "mfa_method" "TwoFactorMethod",
    "mfa_remembered_until" TIMESTAMP(3),
    "user_id" UUID NOT NULL,
    "tenant_id" UUID,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "addresses" (
    "id" UUID NOT NULL,
    "postal_code" VARCHAR(9) NOT NULL,
    "street" TEXT NOT NULL,
    "number" TEXT NOT NULL,
    "address_complement" TEXT,
    "neighborhood" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "state" VARCHAR(2) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "tenant_id" UUID NOT NULL,

    CONSTRAINT "addresses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pix_keys" (
    "id" UUID NOT NULL,
    "type" "PixKeyType" NOT NULL,
    "value" TEXT NOT NULL,
    "status" "PixKeyStatus" NOT NULL DEFAULT 'ACTIVE',
    "account_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "tenant_id" UUID NOT NULL,

    CONSTRAINT "pix_keys_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "partners" (
    "id" UUID NOT NULL,
    "document_number" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "social_name" TEXT,
    "mother_name" TEXT NOT NULL,
    "birth_date" TIMESTAMP(3) NOT NULL,
    "phone_number" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "is_politically_exposed_person" BOOLEAN NOT NULL DEFAULT false,
    "account_id" UUID NOT NULL,
    "address_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "tenant_id" UUID NOT NULL,

    CONSTRAINT "partners_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "accounts" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "legal_name" TEXT,
    "trading_name" TEXT,
    "document" TEXT NOT NULL,
    "person_type" "PersonType" NOT NULL,
    "status" "AccountStatus" NOT NULL DEFAULT 'ACTIVE',
    "onboarding_status" "AccountOnboardingStatus" NOT NULL DEFAULT 'PENDING_APPROVAL',
    "kind" "AccountKind" NOT NULL DEFAULT 'STANDARD',
    "account_number" VARCHAR(20) NOT NULL,
    "account_number_dv" VARCHAR(2),
    "phone_number" TEXT,
    "contact_email" TEXT,
    "social_name" TEXT,
    "mother_name" TEXT,
    "birth_date" TIMESTAMP(3),
    "is_politically_exposed_person" BOOLEAN NOT NULL DEFAULT false,
    "address_id" UUID,
    "fee_plan_id" UUID,
    "commission_plan_id" UUID,
    "account_manager_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),
    "tenant_id" UUID NOT NULL,

    CONSTRAINT "accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "wallets" (
    "id" UUID NOT NULL,
    "balance" DECIMAL(14,2) NOT NULL DEFAULT 0.0,
    "blocked_balance" DECIMAL(14,2) NOT NULL DEFAULT 0.0,
    "currency" VARCHAR(3) NOT NULL DEFAULT 'BRL',
    "kind" "WalletKind" NOT NULL DEFAULT 'DEFAULT',
    "account_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "tenant_id" UUID NOT NULL,

    CONSTRAINT "wallets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "journals" (
    "id" UUID NOT NULL,
    "idempotency_key" TEXT NOT NULL,
    "base_currency" VARCHAR(3) NOT NULL DEFAULT 'BRL',
    "memo" TEXT,
    "initiator" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "tenant_id" UUID NOT NULL,

    CONSTRAINT "journals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "journal_entries" (
    "id" UUID NOT NULL,
    "journal_id" UUID NOT NULL,
    "side" "AccountSide" NOT NULL,
    "amount" DECIMAL(24,8) NOT NULL,
    "currency" VARCHAR(3) NOT NULL,
    "base_amount" DECIMAL(24,8) NOT NULL DEFAULT 0,
    "fx_rate" DECIMAL(24,8) NOT NULL DEFAULT 1.0,
    "memo" TEXT,
    "wallet_id" UUID,
    "account_key" VARCHAR(64),
    "ref_type" TEXT,
    "ref_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "tenant_id" UUID NOT NULL,

    CONSTRAINT "journal_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "charges" (
    "id" UUID NOT NULL,
    "method" "PayMethod" NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "currency" VARCHAR(3) NOT NULL,
    "status" "ChargeStatus" NOT NULL DEFAULT 'ACTIVE',
    "idempotency_key" TEXT,
    "merchant_reference" TEXT,
    "expiresAt" TIMESTAMP(3),
    "gateway" TEXT,
    "gateway_charge_id" TEXT,
    "gatewayPayload" JSONB,
    "pix_emv" TEXT,
    "created_by_user_id" UUID,
    "account_id" UUID NOT NULL,
    "partner_account_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "paid_at" TIMESTAMP(3),
    "canceled_at" TIMESTAMP(3),
    "tenant_id" UUID NOT NULL,

    CONSTRAINT "charges_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "movements" (
    "id" UUID NOT NULL,
    "type" "MovementType" NOT NULL,
    "method" "PayMethod" NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "fee_amount" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "net_amount" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "currency" VARCHAR(3) NOT NULL,
    "idempotency_key" TEXT,
    "partner_commission_amount" DECIMAL(14,2),
    "partner_commission_currency" VARCHAR(3),
    "account_id" UUID NOT NULL,
    "wallet_id" UUID,
    "partner_account_id" UUID,
    "manager_id" UUID,
    "platform_fee_amount" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "manager_fee_amount" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "platform_on_manager_fee_amount" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "fee_breakdown" JSONB,
    "status" "MovementStatus" NOT NULL DEFAULT 'PENDING',
    "occurred_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "charge_id" UUID,
    "original_id" UUID,
    "gateway" TEXT,
    "gateway_movement_id" TEXT,
    "raw" JSONB,
    "accounting_journal_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "tenant_id" UUID NOT NULL,

    CONSTRAINT "movements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "commission_plans" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "validFrom" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "validTo" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "tenant_id" UUID NOT NULL,

    CONSTRAINT "commission_plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "commission_policies" (
    "id" UUID NOT NULL,
    "method" "PayMethod" NOT NULL,
    "applies_to" "MovementType" NOT NULL,
    "base" "CommissionBase" NOT NULL DEFAULT 'FEE',
    "percent_bps" INTEGER NOT NULL DEFAULT 0,
    "fixed_amount" DECIMAL(24,8) NOT NULL DEFAULT 0,
    "min_amount" DECIMAL(24,8) NOT NULL DEFAULT 0,
    "max_amount" DECIMAL(24,8) NOT NULL DEFAULT 0,
    "currency" VARCHAR(3) NOT NULL,
    "valid_from" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "valid_to" TIMESTAMP(3),
    "active" BOOLEAN NOT NULL DEFAULT true,
    "plan_id" UUID,
    "account_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "tenant_id" UUID NOT NULL,

    CONSTRAINT "commission_policies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fee_plans" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "validFrom" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "validTo" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "tenant_id" UUID NOT NULL,

    CONSTRAINT "fee_plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fee_policies" (
    "id" UUID NOT NULL,
    "method" "PayMethod" NOT NULL,
    "applies_to" "MovementType" NOT NULL,
    "percent_bps" INTEGER NOT NULL DEFAULT 0,
    "fixed_amount" DECIMAL(24,8) NOT NULL DEFAULT 0,
    "min_fee" DECIMAL(24,8) NOT NULL DEFAULT 0,
    "max_fee" DECIMAL(24,8) NOT NULL DEFAULT 0,
    "currency" VARCHAR(3) NOT NULL,
    "valid_from" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "valid_to" TIMESTAMP(3),
    "active" BOOLEAN NOT NULL DEFAULT true,
    "plan_id" UUID,
    "account_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "created_by_user_id" UUID,
    "approval_status" "PolicyApprovalStatus" NOT NULL DEFAULT 'APPROVED',
    "requested_at" TIMESTAMP(3),
    "approved_by_user_id" UUID,
    "approved_at" TIMESTAMP(3),
    "rejected_at" TIMESTAMP(3),
    "rejected_reason" VARCHAR(255),
    "tenant_id" UUID NOT NULL,

    CONSTRAINT "fee_policies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "global_settings" (
    "id" UUID NOT NULL,
    "default_fee_plan_id" UUID,
    "default_commission_plan_id" UUID,
    "maintenance_enabled" BOOLEAN NOT NULL DEFAULT false,
    "maintenance_message" VARCHAR(255),
    "terms_of_use_url" TEXT,
    "terms_of_use" TEXT,
    "privacy_policy_url" TEXT,
    "privacy_policy" TEXT,
    "mfa_enforcement" "MfaEnforcement" NOT NULL DEFAULT 'OPTIONAL',
    "mfa_remember_device_days" INTEGER NOT NULL DEFAULT 30,
    "mfa_email_otp_enabled" BOOLEAN NOT NULL DEFAULT true,
    "mfa_totp_enabled" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "tenant_id" UUID NOT NULL,

    CONSTRAINT "global_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "two_factor_settings" (
    "user_id" UUID NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "preferred_method" "TwoFactorMethod",
    "totp_secret_enc" VARCHAR(256),
    "totp_secret_iv" VARCHAR(32),
    "totp_verified_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "tenant_id" UUID NOT NULL,

    CONSTRAINT "two_factor_settings_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "two_factor_recovery_codes" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "code_hash" VARCHAR(128) NOT NULL,
    "used_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "two_factor_setting_id" UUID,
    "tenant_id" UUID NOT NULL,

    CONSTRAINT "two_factor_recovery_codes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "account_manager_codes" (
    "id" UUID NOT NULL,
    "code" VARCHAR(64) NOT NULL,
    "manager_id" UUID NOT NULL,
    "max_users" INTEGER,
    "is_unlimited" BOOLEAN NOT NULL DEFAULT true,
    "used_count" INTEGER NOT NULL DEFAULT 0,
    "status" "AccountManagerCodeStatus" NOT NULL DEFAULT 'ACTIVE',
    "valid_from" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "valid_to" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "tenant_id" UUID NOT NULL,

    CONSTRAINT "account_manager_codes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "manager_code_redemptions" (
    "id" UUID NOT NULL,
    "code_id" UUID NOT NULL,
    "account_id" UUID NOT NULL,
    "used_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "tenant_id" UUID NOT NULL,

    CONSTRAINT "manager_code_redemptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bank_accounts" (
    "id" UUID NOT NULL,
    "holder_name" TEXT NOT NULL,
    "document" TEXT NOT NULL,
    "bankCode" VARCHAR(3) NOT NULL,
    "ispb" VARCHAR(8),
    "branch" TEXT NOT NULL,
    "number" TEXT NOT NULL,
    "type" "BankAccountType" NOT NULL,
    "label" TEXT,
    "verifiedAt" TIMESTAMP(3),
    "active" BOOLEAN NOT NULL DEFAULT true,
    "account_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "tenant_id" UUID NOT NULL,

    CONSTRAINT "bank_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transfers" (
    "id" UUID NOT NULL,
    "kind" "TransferKind" NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "currency" VARCHAR(3) NOT NULL,
    "description" TEXT,
    "from_account_id" UUID,
    "to_account_id" UUID,
    "recipient_bank_account_id" UUID,
    "pix_key_type" "PixKeyType",
    "pix_key_value" TEXT,
    "pix_emv" TEXT,
    "pix_txid" TEXT,
    "pix_e2eid" TEXT,
    "recipient_name" TEXT,
    "recipient_document" TEXT,
    "recipient_ispb" VARCHAR(8),
    "scheduled_at" TIMESTAMP(3),
    "status" "TransferStatus" NOT NULL DEFAULT 'PENDING',
    "failure_code" TEXT,
    "failure_msg" TEXT,
    "gateway" TEXT,
    "gateway_transfer_id" TEXT,
    "raw" JSONB,
    "movement_out_id" UUID,
    "movement_in_id" UUID,
    "idempotency_key" TEXT,
    "created_by_user_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "tenant_id" UUID NOT NULL,

    CONSTRAINT "transfers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "trusted_devices" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "fingerprint_hash" TEXT NOT NULL,
    "displayName" TEXT,
    "platform" TEXT,
    "first_seen_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_seen_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "trusted_until" TIMESTAMP(3) NOT NULL,
    "revoked_at" TIMESTAMP(3),
    "created_ip" TEXT,
    "created_user_agent" TEXT,
    "tenant_id" UUID NOT NULL,

    CONSTRAINT "trusted_devices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "auth_events" (
    "id" UUID NOT NULL,
    "user_id" UUID,
    "session_id" UUID,
    "event_type" "AuthEventType" NOT NULL,
    "success" BOOLEAN NOT NULL,
    "reason" TEXT,
    "ip" TEXT,
    "user_agent" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "tenant_id" UUID NOT NULL,

    CONSTRAINT "auth_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "webauthn_credentials" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "credential_id" TEXT NOT NULL,
    "public_key" TEXT NOT NULL,
    "counter" INTEGER NOT NULL DEFAULT 0,
    "transports" TEXT,
    "aaguid" VARCHAR(36),
    "attestation" TEXT,
    "rpId" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "tenant_id" UUID NOT NULL,

    CONSTRAINT "webauthn_credentials_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tenant_settings" (
    "id" UUID NOT NULL,
    "name" TEXT,
    "description" TEXT,
    "logo_url" TEXT,
    "hero_url" TEXT,
    "default_theme" "Theme" NOT NULL DEFAULT 'DEFAULT',
    "primary_color" TEXT,
    "secondary_color" TEXT,
    "tenant_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tenant_settings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "tenants_slug_key" ON "tenants"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "tenants_primary_domain_id_key" ON "tenants"("primary_domain_id");

-- CreateIndex
CREATE INDEX "tenants_slug_idx" ON "tenants"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "tenant_domains_domain_key" ON "tenant_domains"("domain");

-- CreateIndex
CREATE INDEX "tenant_domains_tenant_id_status_idx" ON "tenant_domains"("tenant_id", "status");

-- CreateIndex
CREATE INDEX "tenant_domains_tenant_id_is_primary_idx" ON "tenant_domains"("tenant_id", "is_primary");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "users_role_idx" ON "users"("role");

-- CreateIndex
CREATE INDEX "users_status_idx" ON "users"("status");

-- CreateIndex
CREATE INDEX "users_account_id_idx" ON "users"("account_id");

-- CreateIndex
CREATE INDEX "users_tenant_id_idx" ON "users"("tenant_id");

-- CreateIndex
CREATE UNIQUE INDEX "users_tenant_id_email_key" ON "users"("tenant_id", "email");

-- CreateIndex
CREATE INDEX "tokens_user_id_type_expires_at_idx" ON "tokens"("user_id", "type", "expires_at");

-- CreateIndex
CREATE INDEX "tokens_type_expires_at_idx" ON "tokens"("type", "expires_at");

-- CreateIndex
CREATE INDEX "tokens_used_at_idx" ON "tokens"("used_at");

-- CreateIndex
CREATE INDEX "tokens_session_id_idx" ON "tokens"("session_id");

-- CreateIndex
CREATE INDEX "tokens_tenant_id_idx" ON "tokens"("tenant_id");

-- CreateIndex
CREATE UNIQUE INDEX "tokens_token_hash_key" ON "tokens"("token_hash");

-- CreateIndex
CREATE INDEX "sessions_user_id_idx" ON "sessions"("user_id");

-- CreateIndex
CREATE INDEX "sessions_expires_at_idx" ON "sessions"("expires_at");

-- CreateIndex
CREATE INDEX "sessions_revoked_at_idx" ON "sessions"("revoked_at");

-- CreateIndex
CREATE INDEX "sessions_mfa_completed_at_idx" ON "sessions"("mfa_completed_at");

-- CreateIndex
CREATE INDEX "sessions_tenant_id_idx" ON "sessions"("tenant_id");

-- CreateIndex
CREATE UNIQUE INDEX "sessions_token_hash_key" ON "sessions"("token_hash");

-- CreateIndex
CREATE INDEX "addresses_tenant_id_idx" ON "addresses"("tenant_id");

-- CreateIndex
CREATE INDEX "pix_keys_account_id_idx" ON "pix_keys"("account_id");

-- CreateIndex
CREATE INDEX "pix_keys_type_status_idx" ON "pix_keys"("type", "status");

-- CreateIndex
CREATE INDEX "pix_keys_tenant_id_idx" ON "pix_keys"("tenant_id");

-- CreateIndex
CREATE UNIQUE INDEX "pix_keys_tenant_id_value_key" ON "pix_keys"("tenant_id", "value");

-- CreateIndex
CREATE INDEX "partners_account_id_idx" ON "partners"("account_id");

-- CreateIndex
CREATE INDEX "partners_document_number_idx" ON "partners"("document_number");

-- CreateIndex
CREATE INDEX "partners_tenant_id_idx" ON "partners"("tenant_id");

-- CreateIndex
CREATE UNIQUE INDEX "partners_tenant_id_document_number_key" ON "partners"("tenant_id", "document_number");

-- CreateIndex
CREATE INDEX "accounts_status_idx" ON "accounts"("status");

-- CreateIndex
CREATE INDEX "accounts_document_idx" ON "accounts"("document");

-- CreateIndex
CREATE INDEX "accounts_fee_plan_id_idx" ON "accounts"("fee_plan_id");

-- CreateIndex
CREATE INDEX "accounts_commission_plan_id_idx" ON "accounts"("commission_plan_id");

-- CreateIndex
CREATE INDEX "accounts_kind_status_idx" ON "accounts"("kind", "status");

-- CreateIndex
CREATE INDEX "accounts_phone_number_idx" ON "accounts"("phone_number");

-- CreateIndex
CREATE INDEX "accounts_contact_email_idx" ON "accounts"("contact_email");

-- CreateIndex
CREATE INDEX "accounts_account_manager_id_idx" ON "accounts"("account_manager_id");

-- CreateIndex
CREATE INDEX "accounts_tenant_id_idx" ON "accounts"("tenant_id");

-- CreateIndex
CREATE UNIQUE INDEX "accounts_tenant_id_account_number_key" ON "accounts"("tenant_id", "account_number");

-- CreateIndex
CREATE INDEX "wallets_currency_idx" ON "wallets"("currency");

-- CreateIndex
CREATE INDEX "wallets_tenant_id_idx" ON "wallets"("tenant_id");

-- CreateIndex
CREATE UNIQUE INDEX "wallets_account_id_currency_kind_key" ON "wallets"("account_id", "currency", "kind");

-- CreateIndex
CREATE UNIQUE INDEX "journals_idempotency_key_key" ON "journals"("idempotency_key");

-- CreateIndex
CREATE INDEX "journals_tenant_id_idx" ON "journals"("tenant_id");

-- CreateIndex
CREATE INDEX "journal_entries_journal_id_idx" ON "journal_entries"("journal_id");

-- CreateIndex
CREATE INDEX "journal_entries_wallet_id_idx" ON "journal_entries"("wallet_id");

-- CreateIndex
CREATE INDEX "journal_entries_account_key_idx" ON "journal_entries"("account_key");

-- CreateIndex
CREATE INDEX "journal_entries_currency_idx" ON "journal_entries"("currency");

-- CreateIndex
CREATE INDEX "journal_entries_ref_type_ref_id_idx" ON "journal_entries"("ref_type", "ref_id");

-- CreateIndex
CREATE INDEX "journal_entries_tenant_id_idx" ON "journal_entries"("tenant_id");

-- CreateIndex
CREATE INDEX "charges_account_id_method_status_created_at_idx" ON "charges"("account_id", "method", "status", "created_at");

-- CreateIndex
CREATE INDEX "charges_expiresAt_idx" ON "charges"("expiresAt");

-- CreateIndex
CREATE INDEX "charges_account_id_merchant_reference_idx" ON "charges"("account_id", "merchant_reference");

-- CreateIndex
CREATE INDEX "charges_created_by_user_id_idx" ON "charges"("created_by_user_id");

-- CreateIndex
CREATE INDEX "charges_partner_account_id_status_created_at_idx" ON "charges"("partner_account_id", "status", "created_at");

-- CreateIndex
CREATE INDEX "charges_tenant_id_idx" ON "charges"("tenant_id");

-- CreateIndex
CREATE UNIQUE INDEX "charges_account_id_idempotency_key_key" ON "charges"("account_id", "idempotency_key");

-- CreateIndex
CREATE UNIQUE INDEX "charges_tenant_id_gateway_gateway_charge_id_key" ON "charges"("tenant_id", "gateway", "gateway_charge_id");

-- CreateIndex
CREATE UNIQUE INDEX "movements_accounting_journal_id_key" ON "movements"("accounting_journal_id");

-- CreateIndex
CREATE INDEX "movements_method_occurred_at_idx" ON "movements"("method", "occurred_at");

-- CreateIndex
CREATE INDEX "movements_manager_id_idx" ON "movements"("manager_id");

-- CreateIndex
CREATE INDEX "movements_account_id_occurred_at_idx" ON "movements"("account_id", "occurred_at");

-- CreateIndex
CREATE INDEX "movements_account_id_status_occurred_at_idx" ON "movements"("account_id", "status", "occurred_at");

-- CreateIndex
CREATE INDEX "movements_wallet_id_idx" ON "movements"("wallet_id");

-- CreateIndex
CREATE INDEX "movements_charge_id_idx" ON "movements"("charge_id");

-- CreateIndex
CREATE INDEX "movements_partner_account_id_status_occurred_at_idx" ON "movements"("partner_account_id", "status", "occurred_at");

-- CreateIndex
CREATE INDEX "movements_tenant_id_idx" ON "movements"("tenant_id");

-- CreateIndex
CREATE UNIQUE INDEX "movements_gateway_gateway_movement_id_tenant_id_key" ON "movements"("gateway", "gateway_movement_id", "tenant_id");

-- CreateIndex
CREATE UNIQUE INDEX "movements_account_id_idempotency_key_key" ON "movements"("account_id", "idempotency_key");

-- CreateIndex
CREATE INDEX "commission_plans_active_validFrom_validTo_idx" ON "commission_plans"("active", "validFrom", "validTo");

-- CreateIndex
CREATE INDEX "commission_plans_tenant_id_idx" ON "commission_plans"("tenant_id");

-- CreateIndex
CREATE UNIQUE INDEX "commission_plans_tenant_id_name_key" ON "commission_plans"("tenant_id", "name");

-- CreateIndex
CREATE INDEX "commission_policies_tenant_id_idx" ON "commission_policies"("tenant_id");

-- CreateIndex
CREATE UNIQUE INDEX "commission_policies_plan_id_method_applies_to_base_currency_key" ON "commission_policies"("plan_id", "method", "applies_to", "base", "currency", "valid_from");

-- CreateIndex
CREATE INDEX "fee_plans_active_validFrom_validTo_idx" ON "fee_plans"("active", "validFrom", "validTo");

-- CreateIndex
CREATE INDEX "fee_plans_tenant_id_idx" ON "fee_plans"("tenant_id");

-- CreateIndex
CREATE UNIQUE INDEX "fee_plans_tenant_id_name_key" ON "fee_plans"("tenant_id", "name");

-- CreateIndex
CREATE INDEX "fee_policies_created_by_user_id_idx" ON "fee_policies"("created_by_user_id");

-- CreateIndex
CREATE INDEX "fee_policies_approval_status_active_valid_from_valid_to_idx" ON "fee_policies"("approval_status", "active", "valid_from", "valid_to");

-- CreateIndex
CREATE INDEX "fee_policies_tenant_id_idx" ON "fee_policies"("tenant_id");

-- CreateIndex
CREATE UNIQUE INDEX "fee_policies_plan_id_account_id_method_applies_to_currency__key" ON "fee_policies"("plan_id", "account_id", "method", "applies_to", "currency", "valid_from");

-- CreateIndex
CREATE UNIQUE INDEX "global_settings_tenant_id_key" ON "global_settings"("tenant_id");

-- CreateIndex
CREATE INDEX "global_settings_maintenance_enabled_idx" ON "global_settings"("maintenance_enabled");

-- CreateIndex
CREATE INDEX "two_factor_settings_tenant_id_idx" ON "two_factor_settings"("tenant_id");

-- CreateIndex
CREATE INDEX "two_factor_recovery_codes_user_id_used_at_idx" ON "two_factor_recovery_codes"("user_id", "used_at");

-- CreateIndex
CREATE INDEX "two_factor_recovery_codes_tenant_id_idx" ON "two_factor_recovery_codes"("tenant_id");

-- CreateIndex
CREATE UNIQUE INDEX "two_factor_recovery_codes_user_id_code_hash_key" ON "two_factor_recovery_codes"("user_id", "code_hash");

-- CreateIndex
CREATE INDEX "account_manager_codes_manager_id_idx" ON "account_manager_codes"("manager_id");

-- CreateIndex
CREATE INDEX "account_manager_codes_status_valid_from_valid_to_idx" ON "account_manager_codes"("status", "valid_from", "valid_to");

-- CreateIndex
CREATE INDEX "account_manager_codes_tenant_id_idx" ON "account_manager_codes"("tenant_id");

-- CreateIndex
CREATE UNIQUE INDEX "account_manager_codes_tenant_id_code_key" ON "account_manager_codes"("tenant_id", "code");

-- CreateIndex
CREATE INDEX "manager_code_redemptions_account_id_used_at_idx" ON "manager_code_redemptions"("account_id", "used_at");

-- CreateIndex
CREATE INDEX "manager_code_redemptions_tenant_id_idx" ON "manager_code_redemptions"("tenant_id");

-- CreateIndex
CREATE UNIQUE INDEX "manager_code_redemptions_code_id_account_id_key" ON "manager_code_redemptions"("code_id", "account_id");

-- CreateIndex
CREATE INDEX "bank_accounts_account_id_active_idx" ON "bank_accounts"("account_id", "active");

-- CreateIndex
CREATE INDEX "bank_accounts_tenant_id_idx" ON "bank_accounts"("tenant_id");

-- CreateIndex
CREATE UNIQUE INDEX "transfers_movement_out_id_key" ON "transfers"("movement_out_id");

-- CreateIndex
CREATE UNIQUE INDEX "transfers_movement_in_id_key" ON "transfers"("movement_in_id");

-- CreateIndex
CREATE INDEX "transfers_kind_status_created_at_idx" ON "transfers"("kind", "status", "created_at");

-- CreateIndex
CREATE INDEX "transfers_from_account_id_created_at_idx" ON "transfers"("from_account_id", "created_at");

-- CreateIndex
CREATE INDEX "transfers_to_account_id_created_at_idx" ON "transfers"("to_account_id", "created_at");

-- CreateIndex
CREATE INDEX "transfers_created_by_user_id_created_at_idx" ON "transfers"("created_by_user_id", "created_at");

-- CreateIndex
CREATE INDEX "transfers_scheduled_at_idx" ON "transfers"("scheduled_at");

-- CreateIndex
CREATE INDEX "transfers_tenant_id_idx" ON "transfers"("tenant_id");

-- CreateIndex
CREATE UNIQUE INDEX "transfers_tenant_id_idempotency_key_key" ON "transfers"("tenant_id", "idempotency_key");

-- CreateIndex
CREATE UNIQUE INDEX "transfers_gateway_gateway_transfer_id_tenant_id_key" ON "transfers"("gateway", "gateway_transfer_id", "tenant_id");

-- CreateIndex
CREATE INDEX "trusted_devices_user_id_trusted_until_revoked_at_idx" ON "trusted_devices"("user_id", "trusted_until", "revoked_at");

-- CreateIndex
CREATE INDEX "trusted_devices_tenant_id_idx" ON "trusted_devices"("tenant_id");

-- CreateIndex
CREATE UNIQUE INDEX "trusted_devices_user_id_fingerprint_hash_key" ON "trusted_devices"("user_id", "fingerprint_hash");

-- CreateIndex
CREATE INDEX "auth_events_user_id_created_at_idx" ON "auth_events"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "auth_events_session_id_idx" ON "auth_events"("session_id");

-- CreateIndex
CREATE INDEX "auth_events_event_type_created_at_idx" ON "auth_events"("event_type", "created_at");

-- CreateIndex
CREATE INDEX "auth_events_tenant_id_idx" ON "auth_events"("tenant_id");

-- CreateIndex
CREATE INDEX "webauthn_credentials_user_id_idx" ON "webauthn_credentials"("user_id");

-- CreateIndex
CREATE INDEX "webauthn_credentials_tenant_id_idx" ON "webauthn_credentials"("tenant_id");

-- CreateIndex
CREATE UNIQUE INDEX "webauthn_credentials_tenant_id_credential_id_key" ON "webauthn_credentials"("tenant_id", "credential_id");

-- CreateIndex
CREATE UNIQUE INDEX "tenant_settings_tenant_id_key" ON "tenant_settings"("tenant_id");

-- CreateIndex
CREATE INDEX "tenant_settings_tenant_id_idx" ON "tenant_settings"("tenant_id");

-- AddForeignKey
ALTER TABLE "tenants" ADD CONSTRAINT "tenants_primary_domain_id_fkey" FOREIGN KEY ("primary_domain_id") REFERENCES "tenant_domains"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tenant_domains" ADD CONSTRAINT "tenant_domains_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tokens" ADD CONSTRAINT "tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tokens" ADD CONSTRAINT "tokens_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "sessions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tokens" ADD CONSTRAINT "tokens_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "addresses" ADD CONSTRAINT "addresses_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pix_keys" ADD CONSTRAINT "pix_keys_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pix_keys" ADD CONSTRAINT "pix_keys_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "partners" ADD CONSTRAINT "partners_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "partners" ADD CONSTRAINT "partners_address_id_fkey" FOREIGN KEY ("address_id") REFERENCES "addresses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "partners" ADD CONSTRAINT "partners_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_address_id_fkey" FOREIGN KEY ("address_id") REFERENCES "addresses"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_fee_plan_id_fkey" FOREIGN KEY ("fee_plan_id") REFERENCES "fee_plans"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_commission_plan_id_fkey" FOREIGN KEY ("commission_plan_id") REFERENCES "commission_plans"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_account_manager_id_fkey" FOREIGN KEY ("account_manager_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wallets" ADD CONSTRAINT "wallets_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wallets" ADD CONSTRAINT "wallets_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "journals" ADD CONSTRAINT "journals_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "journal_entries" ADD CONSTRAINT "journal_entries_journal_id_fkey" FOREIGN KEY ("journal_id") REFERENCES "journals"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "journal_entries" ADD CONSTRAINT "journal_entries_wallet_id_fkey" FOREIGN KEY ("wallet_id") REFERENCES "wallets"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "journal_entries" ADD CONSTRAINT "journal_entries_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "charges" ADD CONSTRAINT "charges_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "charges" ADD CONSTRAINT "charges_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "charges" ADD CONSTRAINT "charges_partner_account_id_fkey" FOREIGN KEY ("partner_account_id") REFERENCES "accounts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "charges" ADD CONSTRAINT "charges_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movements" ADD CONSTRAINT "movements_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movements" ADD CONSTRAINT "movements_wallet_id_fkey" FOREIGN KEY ("wallet_id") REFERENCES "wallets"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movements" ADD CONSTRAINT "movements_partner_account_id_fkey" FOREIGN KEY ("partner_account_id") REFERENCES "accounts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movements" ADD CONSTRAINT "movements_manager_id_fkey" FOREIGN KEY ("manager_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movements" ADD CONSTRAINT "movements_charge_id_fkey" FOREIGN KEY ("charge_id") REFERENCES "charges"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movements" ADD CONSTRAINT "movements_original_id_fkey" FOREIGN KEY ("original_id") REFERENCES "movements"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movements" ADD CONSTRAINT "movements_accounting_journal_id_fkey" FOREIGN KEY ("accounting_journal_id") REFERENCES "journals"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movements" ADD CONSTRAINT "movements_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commission_plans" ADD CONSTRAINT "commission_plans_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commission_policies" ADD CONSTRAINT "commission_policies_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "commission_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commission_policies" ADD CONSTRAINT "commission_policies_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commission_policies" ADD CONSTRAINT "commission_policies_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fee_plans" ADD CONSTRAINT "fee_plans_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fee_policies" ADD CONSTRAINT "fee_policies_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "fee_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fee_policies" ADD CONSTRAINT "fee_policies_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fee_policies" ADD CONSTRAINT "fee_policies_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fee_policies" ADD CONSTRAINT "fee_policies_approved_by_user_id_fkey" FOREIGN KEY ("approved_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fee_policies" ADD CONSTRAINT "fee_policies_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "global_settings" ADD CONSTRAINT "global_settings_default_fee_plan_id_fkey" FOREIGN KEY ("default_fee_plan_id") REFERENCES "fee_plans"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "global_settings" ADD CONSTRAINT "global_settings_default_commission_plan_id_fkey" FOREIGN KEY ("default_commission_plan_id") REFERENCES "commission_plans"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "global_settings" ADD CONSTRAINT "global_settings_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "two_factor_settings" ADD CONSTRAINT "two_factor_settings_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "two_factor_settings" ADD CONSTRAINT "two_factor_settings_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "two_factor_recovery_codes" ADD CONSTRAINT "two_factor_recovery_codes_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "two_factor_recovery_codes" ADD CONSTRAINT "two_factor_recovery_codes_two_factor_setting_id_fkey" FOREIGN KEY ("two_factor_setting_id") REFERENCES "two_factor_settings"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "two_factor_recovery_codes" ADD CONSTRAINT "two_factor_recovery_codes_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "account_manager_codes" ADD CONSTRAINT "account_manager_codes_manager_id_fkey" FOREIGN KEY ("manager_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "account_manager_codes" ADD CONSTRAINT "account_manager_codes_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "manager_code_redemptions" ADD CONSTRAINT "manager_code_redemptions_code_id_fkey" FOREIGN KEY ("code_id") REFERENCES "account_manager_codes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "manager_code_redemptions" ADD CONSTRAINT "manager_code_redemptions_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "manager_code_redemptions" ADD CONSTRAINT "manager_code_redemptions_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bank_accounts" ADD CONSTRAINT "bank_accounts_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bank_accounts" ADD CONSTRAINT "bank_accounts_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transfers" ADD CONSTRAINT "transfers_from_account_id_fkey" FOREIGN KEY ("from_account_id") REFERENCES "accounts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transfers" ADD CONSTRAINT "transfers_to_account_id_fkey" FOREIGN KEY ("to_account_id") REFERENCES "accounts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transfers" ADD CONSTRAINT "transfers_recipient_bank_account_id_fkey" FOREIGN KEY ("recipient_bank_account_id") REFERENCES "bank_accounts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transfers" ADD CONSTRAINT "transfers_movement_out_id_fkey" FOREIGN KEY ("movement_out_id") REFERENCES "movements"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transfers" ADD CONSTRAINT "transfers_movement_in_id_fkey" FOREIGN KEY ("movement_in_id") REFERENCES "movements"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transfers" ADD CONSTRAINT "transfers_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transfers" ADD CONSTRAINT "transfers_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trusted_devices" ADD CONSTRAINT "trusted_devices_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trusted_devices" ADD CONSTRAINT "trusted_devices_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "auth_events" ADD CONSTRAINT "auth_events_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "auth_events" ADD CONSTRAINT "auth_events_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "sessions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "auth_events" ADD CONSTRAINT "auth_events_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "webauthn_credentials" ADD CONSTRAINT "webauthn_credentials_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "webauthn_credentials" ADD CONSTRAINT "webauthn_credentials_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tenant_settings" ADD CONSTRAINT "tenant_settings_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
