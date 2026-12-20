# Funções comuns às demonstrações (source). Só precisam de bash, curl e docker.
set -euo pipefail
STACK="${STACK:-alethea}"
API="${API:-http://localhost:${GATEWAY_PORT:-8080}}"
SWARM_ENV="$(cd "$(dirname "${BASH_SOURCE[0]}")/../secrets" 2>/dev/null && pwd)/swarm.env"
# shellcheck disable=SC1090
[[ -f "$SWARM_ENV" ]] && { set -a; . "$SWARM_ENV"; set +a; }
DEMO_EMAIL="${DEMO_EMAIL:-demo.swarm@alethea.pt}"
DEMO_PASS="${DEMO_PASS:?Falta DEMO_PASS: corre primeiro o deploy-swarm.sh (gera infra/secrets/swarm.env)}"

titulo() { printf '\n\033[1;33m== %s\033[0m\n' "$*"; }
passo() { printf '\033[0;36m-> %s\033[0m\n' "$*"; }

# Devolve um token JWT (regista o utilizador de demonstração na primeira vez).
token() {
  curl -s -o /dev/null -X POST "$API/api/auth/register" -H 'content-type: application/json' \
    -d "{\"username\":\"demo.swarm\",\"email\":\"$DEMO_EMAIL\",\"password\":\"$DEMO_PASS\"}" || true
  local t
  t=$(curl -s -X POST "$API/api/auth/login" -H 'content-type: application/json' \
    -d "{\"email\":\"$DEMO_EMAIL\",\"password\":\"$DEMO_PASS\"}" | sed -n 's/.*"accessToken":"\([^"]*\)".*/\1/p')
  [[ -n "$t" ]] || echo "Login de $DEMO_EMAIL falhou em $API (a conta existe com outra password?)" >&2
  echo "$t"
}

# Um pedido: imprime "código réplica".
pedido() {
  curl -s -o /dev/null -D - --max-time 3 "$@" | tr -d '\r' \
    | awk 'tolower($1)=="x-instance:"{i=$2} /^HTTP/{c=$2} END{printf "%s %s\n", (c?c:"000"), (i?i:"-")}'
}

contentor() { docker ps -q -f "name=${STACK}_$1\." | head -1; }

tarefas() {
  docker service ps "${STACK}_$1" --filter desired-state=running --format '  {{.Name}}  {{.CurrentState}}  {{.ID}}'
}

# Faz pedidos durante N segundos e mostra o resultado de cada um; no fim, o resumo.
trafego() {
  local segundos="$1"; shift
  local ok=0 falhas=0 fim=$((SECONDS + segundos))
  while (( SECONDS < fim )); do
    read -r cod inst < <(pedido "$@")
    if [[ "$cod" =~ ^2 ]]; then ok=$((ok + 1)); printf '\033[32m%s\033[0m %-14s' "$cod" "$inst"
    else falhas=$((falhas + 1)); printf '\033[31m%s\033[0m %-14s' "$cod" "$inst"; fi
    (( (ok + falhas) % 5 == 0 )) && echo
    sleep 0.3
  done
  printf '\nPedidos com sucesso: %d · falhados: %d\n' "$ok" "$falhas"
}
