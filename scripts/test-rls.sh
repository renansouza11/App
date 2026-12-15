#!/usr/bin/env bash
# =============================================================================
# Testes de isolamento do banco, sem rede e sem credenciais.
#
# Sobe um PostgreSQL temporário, aplica supabase/tests/00_local_stub.sql,
# aplica todas as migrations em ordem e roda supabase/tests/rls.sql.
# Sai com código diferente de zero se qualquer verificação falhar.
#
# Requisitos: PostgreSQL 14+ instalado localmente (initdb, pg_ctl, psql).
# Uso: ./scripts/test-rls.sh
# =============================================================================
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PORT="${PGPORT:-54329}"
WORKDIR="$(mktemp -d)"
PGDATA="$WORKDIR/data"
SOCKET="$WORKDIR"

PGBIN="${PGBIN:-}"
if [ -z "$PGBIN" ]; then
  if command -v initdb > /dev/null 2>&1; then
    PGBIN="$(dirname "$(command -v initdb)")"
  else
    PGBIN="$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1 || true)"
  fi
fi

if [ -z "$PGBIN" ] || [ ! -x "$PGBIN/initdb" ]; then
  echo "initdb não encontrado. Instale o PostgreSQL ou defina PGBIN." >&2
  exit 1
fi

# O PostgreSQL recusa rodar como root. Em contêiner (CI, imagem Docker), o
# servidor é iniciado pelo usuário `postgres`; o psql continua rodando como
# você, conectando pelo socket.
AS_SERVER=()
if [ "$(id -u)" = "0" ]; then
  if ! id postgres > /dev/null 2>&1; then
    echo "Rodando como root e não existe o usuário 'postgres'. Rode como usuário comum." >&2
    exit 1
  fi
  chown -R postgres:postgres "$WORKDIR"
  chmod 711 "$WORKDIR"
  AS_SERVER=(su postgres -c)
fi

run_server() {
  if [ ${#AS_SERVER[@]} -gt 0 ]; then
    "${AS_SERVER[@]}" "$1"
  else
    bash -c "$1"
  fi
}

cleanup() {
  run_server "'$PGBIN/pg_ctl' -D '$PGDATA' -m immediate stop" > /dev/null 2>&1 || true
  rm -rf "$WORKDIR"
}
trap cleanup EXIT

echo "→ criando cluster temporário"
run_server "'$PGBIN/initdb' -D '$PGDATA' -U postgres --auth=trust" > "$WORKDIR/initdb.log" 2>&1

echo "→ subindo PostgreSQL na porta $PORT"
run_server "'$PGBIN/pg_ctl' -D '$PGDATA' -o \"-p $PORT -k $SOCKET -c listen_addresses=''\" -l '$WORKDIR/server.log' start" > /dev/null

PSQL=("$PGBIN/psql" -h "$SOCKET" -p "$PORT" -U postgres -v ON_ERROR_STOP=1 -q)

"${PSQL[@]}" -c "create database selah_test;" > /dev/null
PSQL+=(-d selah_test)

echo "→ aplicando stub local do ambiente Supabase"
"${PSQL[@]}" -f "$ROOT/supabase/tests/00_local_stub.sql" > /dev/null

echo "→ aplicando migrations"
for file in "$ROOT"/supabase/migrations/*.sql; do
  printf '   %s\n' "$(basename "$file")"
  "${PSQL[@]}" -f "$file" > /dev/null
done

echo "→ rodando testes de isolamento"
echo
"${PSQL[@]}" -f "$ROOT/supabase/tests/rls.sql"
