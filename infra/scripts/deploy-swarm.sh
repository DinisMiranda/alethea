#!/usr/bin/env bash
# Faz o deploy da Alethea no Docker Swarm:
#   1. inicia o Swarm (se for preciso) e um registo local de imagens;
#   2. gera as chaves JWT e, na primeira vez, as palavras-passe (infra/secrets/swarm.env);
#   3. constrói e envia as imagens;
#   4. faz o deploy de infra/stack.yml e espera que tudo fique pronto.
# Variáveis opcionais: GATEWAY_PORT (8080), GRAFANA_PORT (3001), RABBITMQ_UI_PORT (15672),
# PROXY_STATS_PORT (8404), REGISTRY (127.0.0.1:5000), STACK (alethea).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
SECRETS="$ROOT/infra/secrets"
export REGISTRY="${REGISTRY:-127.0.0.1:5000}"
STACK="${STACK:-alethea}"

docker info --format '{{.Swarm.LocalNodeState}}' | grep -q '^active$' || docker swarm init
# Registo local de imagens só em 127.0.0.1: um serviço do Swarm publicaria a porta em todas as
# interfaces (o ingress ignora o IP), e qualquer pessoa na rede poderia enviar imagens.
# Com vários nós, usar um registo com TLS e autenticação (REGISTRY=…).
if [[ "$REGISTRY" == 127.0.0.1:5000 ]]; then
  if docker service rm registry >/dev/null 2>&1; then   # versões antigas deste script criavam um serviço
    for _ in $(seq 1 20); do nc -z 127.0.0.1 5000 2>/dev/null || break; sleep 1; done
  fi
  if [[ -z "$(docker ps -q -f name=^alethea-registry$)" ]]; then
    docker rm -f alethea-registry >/dev/null 2>&1 || true
    docker run -d --restart=always --name alethea-registry -p 127.0.0.1:5000:5000 registry:2 >/dev/null
  fi
fi

"$ROOT/infra/scripts/gerar-chaves.sh"
mkdir -p "$SECRETS"
aleatorio() { openssl rand -hex 24; }
# Palavras-passe: geradas na primeira vez; as que faltarem (versões novas do stack) são acrescentadas.
[[ -f "$SECRETS/swarm.env" ]] || echo "# Gerado por deploy-swarm.sh. Não vai para o Git." > "$SECRETS/swarm.env"
chmod 600 "$SECRETS/swarm.env"
for v in POSTGRES_PASSWORD REPLICATION_PASSWORD AUTH_DB_PASSWORD CAMPAIGNS_DB_PASSWORD DICE_DB_PASSWORD REALTIME_DB_PASSWORD \
         MONGO_ROOT_PASSWORD CHARACTERS_DB_PASSWORD NOTIFICATIONS_DB_PASSWORD RABBITMQ_PASSWORD RABBITMQ_COOKIE \
         GRAFANA_PASSWORD PATRONI_API_PASSWORD PROXY_STATS_PASSWORD RABBITMQ_AUTH_PASSWORD RABBITMQ_CAMPAIGNS_PASSWORD \
         RABBITMQ_CHARACTERS_PASSWORD RABBITMQ_DICE_PASSWORD RABBITMQ_NOTIFICATIONS_PASSWORD RABBITMQ_REALTIME_PASSWORD DEMO_PASS; do
  grep -q "^$v=" "$SECRETS/swarm.env" || { echo "$v=$(aleatorio)" >> "$SECRETS/swarm.env"; echo "gerada $v"; }
done
if [[ ! -f "$SECRETS/mongo_keyfile" ]]; then
  openssl rand -base64 756 > "$SECRETS/mongo_keyfile"
  chmod 600 "$SECRETS/mongo_keyfile"
fi
set -a; . "$SECRETS/swarm.env"; set +a

# As que os contentores leem como Docker secrets (ficheiros em /run/secrets, fora do env).
mkdir -p "$SECRETS/swarm"; chmod 700 "$SECRETS/swarm"
escrever() { printf '%s' "$2" > "$SECRETS/swarm/$1"; chmod 600 "$SECRETS/swarm/$1"; }
escrever mongo_root_password "$MONGO_ROOT_PASSWORD"
escrever grafana_password "$GRAFANA_PASSWORD"
escrever rabbitmq_admin_password "$RABBITMQ_PASSWORD"
for s in auth campaigns characters dice notifications realtime; do
  var="RABBITMQ_$(echo "$s" | tr '[:lower:]' '[:upper:]')_PASSWORD"
  escrever "rabbitmq_${s}_password" "${!var}"
done

# As configs e os secrets do Swarm não se alteram depois de criados: o nome de cada um leva um
# resumo do conteúdo do seu ficheiro (V_<nome>). Mudar um ficheiro só recria o que o usa; por
# exemplo, mudar o painel do Grafana não reinicia os nós do RabbitMQ.
while read -r nome ficheiro; do
  export "V_$nome=$(shasum < "$ROOT/infra/$ficheiro" | cut -c1-10)"
done < <(sed -nE 's/^  ([a-z_]+): \{ name: "[a-z_]+_\$\{V_[a-z_]+:-1\}", file: \.\/([^ ]+) \}$/\1 \2/p' "$ROOT/infra/stack.yml")

# Nós de dados: com uma só máquina, esta recebe as 3 labels (ver x-dados-deploy no stack.yml).
if [[ "$(docker node ls -q | wc -l | tr -d ' ')" == 1 ]]; then
  docker node update --label-add alethea.dados1=true --label-add alethea.dados2=true --label-add alethea.dados3=true "$(docker node ls -q)" >/dev/null
fi

build() { docker build -q -t "$REGISTRY/alethea-$1:latest" "$2" >/dev/null && docker push -q "$REGISTRY/alethea-$1:latest" >/dev/null && echo "imagem $1 pronta"; }
build gateway "$ROOT/gateway"
build postgres "$ROOT/infra/swarm/postgres"
for s in auth campaigns characters dice notifications realtime; do build "$s" "$ROOT/services/$s"; done

cd "$ROOT/infra"
docker stack deploy --detach=true --with-registry-auth -c stack.yml "$STACK"

# O post-bootstrap.sh só corre quando o cluster PostgreSQL nasce. Num cluster que já existia, um
# serviço novo ficaria sem base de dados: cria-a aqui, no primário, se faltar. Espera pela base de
# dados dice, a última do post-bootstrap.sh, para não se meter a meio dele num cluster novo.
garantir_bd() {
  local nome="$1" senha="$2" c
  for _ in $(seq 1 60); do
    for c in $(docker ps -q -f "name=^${STACK}_postgres-[123]\."); do
      [[ "$(docker exec "$c" psql -tAc "SELECT 1 FROM pg_database WHERE datname = 'dice' AND NOT pg_is_in_recovery()" postgres 2>/dev/null)" == 1 ]] || continue
      [[ "$(docker exec "$c" psql -tAc "SELECT 1 FROM pg_database WHERE datname = '$nome'" postgres)" == 1 ]] && return 0
      docker exec -i "$c" psql -q -v ON_ERROR_STOP=1 postgres <<SQL && echo "base de dados $nome criada" && return 0
DO \$\$ BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = '$nome') THEN CREATE ROLE $nome LOGIN PASSWORD '$senha'; END IF;
END \$\$;
CREATE DATABASE $nome OWNER $nome;
REVOKE CONNECT ON DATABASE $nome FROM PUBLIC;
SQL
    done
    sleep 3
  done
  echo "Não encontrei o primário do PostgreSQL nesta máquina: confirma se a base de dados $nome existe."
}
garantir_bd realtime "$REALTIME_DB_PASSWORD"

echo "À espera que os serviços fiquem prontos (o primeiro arranque demora 1 a 3 minutos)…"
for _ in $(seq 1 90); do
  faltam=$(docker stack services "$STACK" --format '{{.Name}} {{.Mode}} {{.Replicas}}' \
    | awk '$1 !~ /-init$/ { split($3, r, "/"); if (r[1] != r[2]) print $1 }')
  [[ -z "$faltam" ]] && break
  sleep 5
done
docker stack services "$STACK" --format 'table {{.Name}}\t{{.Replicas}}\t{{.Image}}'
if [[ -n "${faltam:-}" ]]; then echo "Ainda por arrancar: $faltam"; exit 1; fi

cat <<FIM

Alethea no Swarm:
  API (gateway)        http://localhost:${GATEWAY_PORT:-8080}
  Swagger              http://localhost:${GATEWAY_PORT:-8080}/api/<auth|campaigns|characters|combates|dice|notifications>/docs
  Logs (Grafana)       http://localhost:${GRAFANA_PORT:-3001}   (admin / GRAFANA_PASSWORD em infra/secrets/swarm.env)
  RabbitMQ             http://localhost:${RABBITMQ_UI_PORT:-15672}  (alethea / RABBITMQ_PASSWORD)
  Estado do proxy      http://localhost:${PROXY_STATS_PORT:-8404}   (admin / PROXY_STATS_PASSWORD)
Demonstrações: infra/scripts/demo-escala.sh e infra/scripts/demo-falha.sh
FIM
