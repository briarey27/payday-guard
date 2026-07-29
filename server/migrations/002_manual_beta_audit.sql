create table nuqora_access.entitlement_audit (
  id bigint generated always as identity primary key,
  entitlement_id bigint not null
    references nuqora_access.entitlements(id) on delete restrict,
  account_id bigint not null
    references nuqora_access.accounts(id) on delete restrict,
  product_key text not null,
  action text not null,
  operator_id text not null,
  reason text not null,
  previous_tier text,
  previous_status text,
  previous_expires_at timestamptz,
  previous_source text,
  new_tier text not null,
  new_status text not null,
  new_expires_at timestamptz,
  new_source text not null,
  created_at timestamptz not null default now(),
  constraint entitlement_audit_product_key_allowed check (
    product_key = 'nuqora-money'
  ),
  constraint entitlement_audit_action_allowed check (
    action in ('grant', 'revoke')
  ),
  constraint entitlement_audit_operator_id_length check (
    char_length(operator_id) between 2 and 120
  ),
  constraint entitlement_audit_reason_length check (
    char_length(reason) between 3 and 500
  ),
  constraint entitlement_audit_previous_tier_allowed check (
    previous_tier is null or previous_tier in ('free', 'full')
  ),
  constraint entitlement_audit_previous_status_allowed check (
    previous_status is null
    or previous_status in ('active', 'grace', 'expired', 'revoked')
  ),
  constraint entitlement_audit_previous_source_allowed check (
    previous_source is null
    or previous_source in ('manual_beta', 'payment', 'support')
  ),
  constraint entitlement_audit_new_tier_allowed check (
    new_tier in ('free', 'full')
  ),
  constraint entitlement_audit_new_status_allowed check (
    new_status in ('active', 'grace', 'expired', 'revoked')
  ),
  constraint entitlement_audit_new_source_allowed check (
    new_source in ('manual_beta', 'payment', 'support')
  )
);

create index entitlement_audit_account_created_idx
  on nuqora_access.entitlement_audit (account_id, created_at desc);

create index entitlement_audit_entitlement_id_idx
  on nuqora_access.entitlement_audit (entitlement_id);
