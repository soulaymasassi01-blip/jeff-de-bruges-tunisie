#!/usr/bin/env bash
# Prépare une base PostgreSQL LOCALE pour le développement (inutile sur Supabase,
# où les rôles anon/authenticated existent déjà).
# Usage : sudo -u postgres bash scripts/db-local-setup.sh [nom_base] [utilisateur] [mot_de_passe]
set -euo pipefail
DB="${1:-jdb}"; USER_NAME="${2:-jdb}"; PASS="${3:-jdb_local_dev}"
psql -v ON_ERROR_STOP=1 <<SQL
do \$\$ begin
  if not exists (select 1 from pg_roles where rolname = '${USER_NAME}') then
    create role ${USER_NAME} login password '${PASS}' createdb;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
end \$\$;
SQL
psql -tc "select 1 from pg_database where datname = '${DB}'" | grep -q 1 || psql -c "create database ${DB} owner ${USER_NAME};"
echo "Base '${DB}' prête pour l'utilisateur '${USER_NAME}'."
