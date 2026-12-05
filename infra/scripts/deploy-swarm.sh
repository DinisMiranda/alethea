#!/usr/bin/env bash
# Constrói as imagens, envia-as para um registo local e faz o deploy do stack no Docker Swarm.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
REGISTRY="${REGISTRY:-127.0.0.1:5000}"

docker info --format '{{.Swarm.LocalNodeState}}' | grep -q active || docker swarm init
docker service inspect registry >/dev/null 2>&1 || docker service create --name registry --publish 5000:5000 registry:2

"$ROOT/infra/scripts/gerar-chaves.sh"

build() { docker build -t "$REGISTRY/alethea-$1:latest" "$2" && docker push "$REGISTRY/alethea-$1:latest"; }
build gateway "$ROOT/gateway"
for s in auth campaigns characters dice notifications; do build "$s" "$ROOT/services/$s"; done

cd "$ROOT/infra"
REGISTRY="$REGISTRY" docker stack deploy -c stack.yml alethea
docker stack services alethea
