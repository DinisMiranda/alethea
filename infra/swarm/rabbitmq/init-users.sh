#!/bin/sh
# Tarefa de arranque: cria um utilizador RabbitMQ por serviço, sem acesso ao painel, que só pode
# declarar as suas filas e só pode publicar as routing keys dos seus eventos (permissões de tópico).
# Assim um serviço comprometido não consegue, por exemplo, forjar "utilizador.eliminado".
# O utilizador "alethea" (RABBITMQ_DEFAULT_USER) fica só para administração e para o painel.
set -eu
API="http://proxy:15672/api"
ADMIN="alethea:$(cat /run/secrets/rabbitmq_admin_password)"

until curl -fsS -u "$ADMIN" "$API/overview" >/dev/null 2>&1; do echo "à espera do RabbitMQ…"; sleep 3; done

# serviço  routing keys que pode publicar
utilizador() {
  nome="$1"; publica="$2"; senha="$(cat "/run/secrets/rabbitmq_${nome}_password")"
  recursos="^(alethea\\\\.events|${nome}\\\\..*)$"
  curl -fsS -u "$ADMIN" -X PUT -H 'content-type: application/json' "$API/users/$nome" \
    -d "{\"password\":\"$senha\",\"tags\":\"\"}"
  curl -fsS -u "$ADMIN" -X PUT -H 'content-type: application/json' "$API/permissions/%2F/$nome" \
    -d "{\"configure\":\"$recursos\",\"write\":\"$recursos\",\"read\":\"$recursos\"}"
  curl -fsS -u "$ADMIN" -X PUT -H 'content-type: application/json' "$API/topic-permissions/%2F/$nome" \
    -d "{\"exchange\":\"alethea.events\",\"write\":\"$publica\",\"read\":\".*\"}"
  echo "utilizador $nome pronto"
}

utilizador auth          '^utilizador\\.'
utilizador campaigns     '^(convite|sessao|campanha|membro)\\.'
utilizador dice          '^dado\\.'
utilizador characters    '^personagem\\.'
utilizador notifications '^$'
utilizador realtime      '^combate\\.'
echo "RabbitMQ pronto"
