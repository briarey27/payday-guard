create schema if not exists nuqora_access;

create table nuqora_access.accounts (
  id bigint generated always as identity primary key,
  public_id text not null unique,
  email_normalized text not null unique,
  email_display text not null,
  verified_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint accounts_public_id_not_empty check (char_length(public_id) >= 20),
  constraint accounts_email_normalized_length check (
    char_length(email_normalized) between 3 and 320
  ),
  constraint accounts_email_display_length check (
    char_length(email_display) between 3 and 320
  )
);

create table nuqora_access.email_codes (
  id bigint generated always as identity primary key,
  email_normalized text not null,
  code_digest bytea not null,
  request_fingerprint bytea not null,
  attempts smallint not null default 0,
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint email_codes_email_length check (
    char_length(email_normalized) between 3 and 320
  ),
  constraint email_codes_digest_length check (octet_length(code_digest) = 32),
  constraint email_codes_fingerprint_length check (
    octet_length(request_fingerprint) = 32
  ),
  constraint email_codes_attempts_range check (attempts between 0 and 20),
  constraint email_codes_expiry_after_creation check (expires_at > created_at)
);

create index email_codes_email_created_idx
  on nuqora_access.email_codes (email_normalized, created_at desc);

create index email_codes_fingerprint_created_idx
  on nuqora_access.email_codes (request_fingerprint, created_at desc);

create index email_codes_active_email_idx
  on nuqora_access.email_codes (email_normalized, expires_at desc)
  where consumed_at is null;

create table nuqora_access.sessions (
  id bigint generated always as identity primary key,
  account_id bigint not null references nuqora_access.accounts(id)
    on delete cascade,
  token_digest bytea not null unique,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  constraint sessions_digest_length check (octet_length(token_digest) = 32),
  constraint sessions_expiry_after_creation check (expires_at > created_at)
);

create index sessions_account_id_idx
  on nuqora_access.sessions (account_id);

create index sessions_active_expiry_idx
  on nuqora_access.sessions (expires_at)
  where revoked_at is null;

create table nuqora_access.entitlements (
  id bigint generated always as identity primary key,
  account_id bigint not null references nuqora_access.accounts(id)
    on delete cascade,
  product_key text not null,
  tier text not null,
  status text not null,
  starts_at timestamptz not null default now(),
  expires_at timestamptz,
  source text not null,
  source_reference text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint entitlements_account_product_unique unique (
    account_id,
    product_key
  ),
  constraint entitlements_product_key_allowed check (
    product_key = 'nuqora-money'
  ),
  constraint entitlements_tier_allowed check (tier in ('free', 'full')),
  constraint entitlements_status_allowed check (
    status in ('active', 'grace', 'expired', 'revoked')
  ),
  constraint entitlements_source_allowed check (
    source in ('manual_beta', 'payment', 'support')
  ),
  constraint entitlements_expiry_after_start check (
    expires_at is null or expires_at > starts_at
  )
);
