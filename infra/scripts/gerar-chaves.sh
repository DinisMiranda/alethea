#!/usr/bin/env bash
# Gera o par de chaves RS256 do JWT. A privada só vai para o serviço Auth;
# a pública vai para todos os serviços, que validam os tokens sem falar com o Auth.
set -euo pipefail
DIR="$(cd "$(dirname "$0")/.." && pwd)/secrets"
mkdir -p "$DIR"
if [[ -f "$DIR/jwt_private.pem" ]]; then
  echo "As chaves já existem em $DIR"
  exit 0
fi
openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out "$DIR/jwt_private.pem"
openssl rsa -in "$DIR/jwt_private.pem" -pubout -out "$DIR/jwt_public.pem"
chmod 600 "$DIR/jwt_private.pem"
echo "Chaves criadas em $DIR"
