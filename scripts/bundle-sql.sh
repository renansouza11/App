#!/usr/bin/env bash
# =============================================================================
# Gera supabase/setup.sql: as migrations concatenadas na ordem numérica.
#
# A fonte da verdade é supabase/migrations/. Este arquivo existe só para que o
# banco possa ser criado de uma vez, colando tudo no SQL Editor do Supabase.
# Rode depois de criar ou alterar qualquer migration.
#
# Uso: npm run db:bundle
# =============================================================================
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUT="$ROOT/supabase/setup.sql"

shopt -s nullglob
FILES=("$ROOT"/supabase/migrations/*.sql)
if [ ${#FILES[@]} -eq 0 ]; then
  echo "Nenhuma migration encontrada em supabase/migrations/." >&2
  exit 1
fi

{
  cat <<'HEADER'
-- ===========================================================================
-- SELAH — instalação completa do banco, em um único arquivo.
--
-- GERADO AUTOMATICAMENTE. Não edite aqui: altere as migrations em
-- supabase/migrations/ e rode `npm run db:bundle`.
--
-- Para instalar: Supabase > SQL Editor > New query > cole tudo > Run.
--
-- É idempotente nos pontos em que precisa ser (create ... if not exists,
-- drop policy if exists, on conflict do nothing), então rodar duas vezes não
-- quebra o banco. Ainda assim, rode em um projeto novo.
-- ===========================================================================
HEADER
  printf '\n-- Migrations incluídas, nesta ordem:\n'
  for f in "${FILES[@]}"; do printf -- '--   %s\n' "$(basename "$f")"; done
  for f in "${FILES[@]}"; do
    printf '\n\n-- >>> %s <<<\n\n' "$(basename "$f")"
    cat "$f"
  done
} > "$OUT"

echo "Gerado $OUT ($(wc -l < "$OUT") linhas, ${#FILES[@]} migrations)."
