#!/usr/bin/env bash
# Verificações automáticas do Claude Code (ver .claude/settings.json).
#
#   verificar.sh ficheiro   PostToolUse (Write|Edit): verifica só a parte do projeto
#                           do ficheiro alterado. Se falhar, sai com 2 e o erro volta
#                           ao Claude, que o corrige logo.
#   verificar.sh tudo       Stop: typecheck, lint e todos os testes (como o CI), só se
#                           houver código novo desde a última verificação que passou.
#                           Se falhar, o Claude não pode dar a tarefa por terminada.
set -uo pipefail

ROOT="${CLAUDE_PROJECT_DIR:-$(git rev-parse --show-toplevel)}"
cd "$ROOT" || exit 0
INPUT="$(cat)"
MARCA="$ROOT/.git/claude-verificado"
DICE_PY="$ROOT/services/dice/.venv/bin/python"

falha() { # $1 = o que falhou, $2 = saída
  printf 'Verificação falhou: %s\n\n%s\n' "$1" "$(printf '%s' "$2" | tail -40)" >&2
  exit 2
}

corre() { # $1 = descrição, resto = comando
  local nome="$1"; shift
  local out
  out="$("$@" 2>&1)" || falha "$nome" "$out"
}

pytest_dice() {
  if [[ -x "$DICE_PY" ]]; then
    corre "pytest (services/dice)" bash -c "cd services/dice && .venv/bin/python -m pytest -q"
  else
    echo "Aviso: services/dice/.venv não existe, os testes de Python não correram." >&2
  fi
}

modo_ficheiro() {
  local f
  f="$(printf '%s' "$INPUT" | jq -r '.tool_input.file_path // .tool_response.filePath // empty')"
  [[ -z "$f" ]] && exit 0
  f="${f#"$ROOT"/}"

  case "$f" in
    apps/mobile/*.ts|apps/mobile/*.tsx)
      corre "eslint $f" bash -c "cd apps/mobile && npx eslint --max-warnings 0 \"${f#apps/mobile/}\""
      corre "typecheck (apps/mobile)" bash -c "cd apps/mobile && npx tsc --noEmit"
      ;;
    packages/tokens/*.ts)
      corre "typecheck (tokens)" npm run typecheck --workspace packages/tokens
      corre "typecheck (apps/mobile, usa os tokens)" bash -c "cd apps/mobile && npx tsc --noEmit"
      ;;
    services/dice/*.py)
      pytest_dice
      ;;
    services/*/src/*.js|services/*/test/*.js)
      local svc="${f#services/}"; svc="${svc%%/*}"
      corre "testes (services/$svc)" npm test --workspace "services/$svc"
      ;;
  esac
  exit 0
}

modo_tudo() {
  # Evita ciclos: se o Claude já tentou parar depois de uma falha, deixa-o parar e avisa.
  if [[ "$(printf '%s' "$INPUT" | jq -r '.stop_hook_active // false')" == "true" ]]; then
    echo '{"systemMessage": "As verificações continuam a falhar: vê o último erro antes de confiar nesta alteração."}'
    exit 0
  fi

  local head estado alterados
  head="$(git rev-parse HEAD 2>/dev/null)"
  estado="$(git status --porcelain -- apps packages services gateway infra 2>/dev/null)"
  # Nada mudou desde a última verificação que passou: não há nada a verificar.
  if [[ -z "$estado" && -f "$MARCA" && "$(cat "$MARCA")" == "$head" ]]; then
    exit 0
  fi
  alterados="$( { git diff --name-only "$(cat "$MARCA" 2>/dev/null || echo HEAD)" 2>/dev/null; printf '%s\n' "$estado" | cut -c4-; } | sort -u)"
  if ! printf '%s\n' "$alterados" | grep -qE '^(apps|packages|services)/.*\.(ts|tsx|js|py)$'; then
    [[ -z "$estado" ]] && printf '%s' "$head" > "$MARCA"
    exit 0
  fi

  corre "npm run typecheck" npm run typecheck
  corre "npm run lint" npm run lint
  corre "npm test" npm test
  pytest_dice

  # Só fica marcado como verificado quando não há alterações por guardar.
  [[ -z "$estado" ]] && printf '%s' "$head" > "$MARCA"
  echo '{"systemMessage": "Verificações passaram: typecheck, lint e testes."}'
  exit 0
}

case "${1:-}" in
  ficheiro) modo_ficheiro ;;
  tudo) modo_tudo ;;
  *) echo "uso: verificar.sh ficheiro|tudo" >&2; exit 0 ;;
esac
