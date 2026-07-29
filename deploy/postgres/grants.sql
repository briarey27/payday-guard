\set ON_ERROR_STOP on

revoke all on schema nuqora_access from public;
revoke all on all tables in schema nuqora_access from public;
revoke all on all sequences in schema nuqora_access from public;

grant usage on schema nuqora_access to nuqora_access_runtime;
grant select, insert, update
  on nuqora_access.accounts,
     nuqora_access.email_codes,
     nuqora_access.sessions
  to nuqora_access_runtime;
grant select
  on nuqora_access.entitlements
  to nuqora_access_runtime;
grant usage, select
  on sequence nuqora_access.accounts_id_seq,
              nuqora_access.email_codes_id_seq,
              nuqora_access.sessions_id_seq
  to nuqora_access_runtime;

grant usage on schema nuqora_access to nuqora_entitlement_operator;
grant select
  on nuqora_access.accounts
  to nuqora_entitlement_operator;
grant select, insert, update
  on nuqora_access.entitlements
  to nuqora_entitlement_operator;
grant insert
  on nuqora_access.entitlement_audit
  to nuqora_entitlement_operator;
grant usage, select
  on sequence nuqora_access.entitlements_id_seq,
              nuqora_access.entitlement_audit_id_seq
  to nuqora_entitlement_operator;

revoke all
  on nuqora_access.schema_migrations
  from nuqora_access_runtime, nuqora_entitlement_operator;
revoke all
  on nuqora_access.email_codes,
     nuqora_access.sessions
  from nuqora_entitlement_operator;
revoke all
  on nuqora_access.entitlement_audit
  from nuqora_access_runtime;
