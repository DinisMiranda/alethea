#!/usr/bin/env bash
# Demonstração de escalabilidade: aumenta e reduz as réplicas de um serviço com o Docker Swarm,
# sem tocar em nenhuma configuração, e mostra os pedidos a serem distribuídos pelas réplicas.
#   ./infra/scripts/demo-escala.sh [serviço] [réplicas]     (por omissão: dice 6)
source "$(dirname "$0")/lib-demo.sh"
SERVICO="${1:-dice}"
NOVAS="${2:-6}"
case "$SERVICO" in
  dice) ROTA=/api/dice/openapi.json ;; auth) ROTA=/api/auth/openapi.json ;;
  campaigns) ROTA=/api/campaigns/openapi.json ;; characters) ROTA=/api/characters/openapi.json ;;
  notifications) ROTA=/api/notifications/openapi.json ;; realtime) ROTA=/api/combates/openapi.json ;; *) echo "Serviço desconhecido: $SERVICO"; exit 1 ;;
esac
ANTES=$(docker service inspect "${STACK}_$SERVICO" --format '{{.Spec.Mode.Replicated.Replicas}}')

replicas_que_respondem() {
  for _ in $(seq 1 30); do pedido "$API$ROTA"; done | awk '{print $2}' | sort | uniq -c | sort -rn
}

titulo "1. Estado atual: $SERVICO com $ANTES réplicas"
tarefas "$SERVICO"
passo "30 pedidos pelo gateway (cabeçalho X-Instance = réplica que respondeu):"
replicas_que_respondem

titulo "2. docker service scale ${STACK}_$SERVICO=$NOVAS"
docker service scale "${STACK}_$SERVICO=$NOVAS"
tarefas "$SERVICO"
sleep 5
passo "Os mesmos 30 pedidos: o gateway já reparte pelas réplicas novas, sem mudar configuração."
replicas_que_respondem

titulo "3. Voltar a $ANTES réplicas"
docker service scale "${STACK}_$SERVICO=$ANTES"
tarefas "$SERVICO"
