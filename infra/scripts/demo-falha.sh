#!/usr/bin/env bash
# Demonstração de tolerância a falhas: mata um componente enquanto chegam pedidos à API.
#   ./infra/scripts/demo-falha.sh servico    réplica do Campanhas (por omissão)
#   ./infra/scripts/demo-falha.sh gateway    réplica do gateway
#   ./infra/scripts/demo-falha.sh postgres   primário do PostgreSQL (failover do Patroni)
#   ./infra/scripts/demo-falha.sh mongo      primário do MongoDB (eleição no replica set)
#   ./infra/scripts/demo-falha.sh rabbitmq   um nó do RabbitMQ (filas quorum)
source "$(dirname "$0")/lib-demo.sh"
ALVO="${1:-servico}"
TOKEN="$(token)"
[[ -n "$TOKEN" ]] || { echo "Não consegui autenticar em $API. O stack está a correr?"; exit 1; }
AUTH=(-H "Authorization: Bearer $TOKEN")

patroni() {
  for n in 1 2 3; do
    c=$(contentor "postgres-$n"); [[ -n "$c" ]] || continue
    docker exec "$c" /opt/patroni/bin/patronictl -c /etc/patroni/patroni.yml list 2>/dev/null && return
  done
}
# Desliga um nó (como se a máquina caísse): o Swarm não o recria até ser ligado de novo.
desligar() { docker service scale -d "${STACK}_$1=0" >/dev/null; }
ligar() { docker service scale -d "${STACK}_$1=1" >/dev/null; }
MONGO_AUTH='db.getSiblingDB("admin").auth("root", fs.readFileSync("/run/secrets/mongo_root_password", "utf8").trim());'
mongo_estado() {
  for n in 1 2 3; do
    c=$(contentor "mongo-$n"); [[ -n "$c" ]] || continue
    docker exec "$c" mongosh --quiet --eval "$MONGO_AUTH"'rs.status().members.map(m => "  " + m.name + "  " + m.stateStr).join("\n")' 2>/dev/null && return
  done
}
mongo_primario() {
  for n in 1 2 3; do
    c=$(contentor "mongo-$n"); [[ -n "$c" ]] || continue
    p=$(docker exec "$c" mongosh --quiet --eval "$MONGO_AUTH"'rs.status().members.find(m => m.stateStr === "PRIMARY").name' 2>/dev/null) && { echo "${p%%:*}"; return; }
  done
}

case "$ALVO" in
  servico|gateway)
    S=$([[ "$ALVO" == gateway ]] && echo gateway || echo campaigns)
    titulo "Falha de uma réplica de $S"
    tarefas "$S"
    passo "Pedidos à API (GET /api/campaigns) antes da falha:"
    trafego 4 "${AUTH[@]}" "$API/api/campaigns"
    VITIMA=$(contentor "$S")
    passo "docker kill $VITIMA  (uma réplica de $S)"
    docker kill "$VITIMA" >/dev/null
    trafego 12 "${AUTH[@]}" "$API/api/campaigns"
    passo "O Swarm criou uma réplica nova para repor o número pedido:"
    tarefas "$S"
    ;;
  postgres)
    titulo "Falha do primário do PostgreSQL"
    patroni
    LIDER=$(patroni | awk -F'|' '/Leader/ {gsub(/ /, "", $2); print $2}')
    [[ -n "$LIDER" ]] || { echo "O cluster PostgreSQL não tem primário neste momento (eleição em curso?). Tenta daqui a uns segundos." >&2; exit 1; }
    passo "Pedidos que escrevem na base de dados (POST /api/dice/rolls):"
    trafego 4 "${AUTH[@]}" -X POST -H 'content-type: application/json' -d '{"expression":"1d20"}' "$API/api/dice/rolls"
    passo "Desligar $LIDER, o primário (docker service scale ${STACK}_$LIDER=0)"
    desligar "$LIDER"
    passo "Durante a eleição (alguns segundos) as escritas falham; depois voltam sozinhas:"
    trafego 40 "${AUTH[@]}" -X POST -H 'content-type: application/json' -d '{"expression":"1d20"}' "$API/api/dice/rolls"
    passo "O Patroni promoveu uma das réplicas:"
    patroni
    passo "Ligar $LIDER de novo: volta como réplica do novo primário."
    ligar "$LIDER"; sleep 25; patroni
    ;;
  mongo)
    titulo "Falha do primário do MongoDB"
    mongo_estado
    P=$(mongo_primario)
    [[ -n "$P" ]] || { echo "O replica set não tem primário neste momento. Tenta daqui a uns segundos." >&2; exit 1; }
    passo "Pedidos às fichas (GET /api/characters):"
    trafego 4 "${AUTH[@]}" "$API/api/characters"
    passo "Desligar $P, o primário (docker service scale ${STACK}_$P=0)"
    desligar "$P"
    trafego 25 "${AUTH[@]}" "$API/api/characters"
    passo "O replica set elegeu outro primário:"
    mongo_estado
    passo "Ligar $P de novo: volta ao replica set (o mongo-1 tem prioridade maior e retoma o primário)."
    ligar "$P"; sleep 20; mongo_estado
    ;;
  rabbitmq)
    titulo "Falha de um nó do RabbitMQ"
    docker exec "$(contentor rabbitmq-2)" rabbitmqctl list_queues name type members 2>/dev/null
    passo "Desligar rabbitmq-1 (docker service scale ${STACK}_rabbitmq-1=0)"
    desligar rabbitmq-1
    passo "Lançamentos (publicam o evento dado.lancado) continuam a funcionar:"
    trafego 15 "${AUTH[@]}" -X POST -H 'content-type: application/json' -d '{"expression":"2d6"}' "$API/api/dice/rolls"
    passo "As filas quorum continuam com maioria (2 de 3 nós):"
    docker exec "$(contentor rabbitmq-2)" rabbitmqctl list_queues name type leader online 2>/dev/null
    passo "Ligar rabbitmq-1 de novo."
    ligar rabbitmq-1
    ;;
  *) sed -n 2,8p "$0"; exit 1 ;;
esac
