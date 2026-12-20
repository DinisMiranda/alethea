#!/bin/sh
# Tarefa de arranque (corre até ter sucesso): inicia o replica set rs0 com os 3 nós e cria um
# utilizador por serviço, com acesso só à sua base de dados. É idempotente.
set -eu
# A password do root vem de um Docker secret e é lida dentro do mongosh (não vai para a linha de
# comandos, onde apareceria no ps).
ROOT='mongosh --quiet'
AUTH='db.getSiblingDB("admin").auth("root", fs.readFileSync("/run/secrets/mongo_root_password", "utf8").trim());'

until mongosh --quiet --host mongo-1 --eval 'db.runCommand({ ping: 1 }).ok' >/dev/null 2>&1; do sleep 2; done
until mongosh --quiet --host mongo-2 --eval 'db.runCommand({ ping: 1 }).ok' >/dev/null 2>&1; do sleep 2; done
until mongosh --quiet --host mongo-3 --eval 'db.runCommand({ ping: 1 }).ok' >/dev/null 2>&1; do sleep 2; done

$ROOT --host mongo-1 --eval "$AUTH"'
try { rs.status(); print("replica set já iniciado"); }
catch (e) {
  rs.initiate({ _id: "rs0", members: [
    { _id: 0, host: "mongo-1:27017", priority: 2 },
    { _id: 1, host: "mongo-2:27017", priority: 1 },
    { _id: 2, host: "mongo-3:27017", priority: 1 } ] });
  print("replica set iniciado");
}'

# Espera pelo primário e cria os utilizadores (no primário, seja ele qual for).
until $ROOT --host "rs0/mongo-1:27017,mongo-2:27017,mongo-3:27017" --eval "$AUTH"'db.hello().isWritablePrimary' 2>/dev/null | grep -q true; do sleep 2; done
$ROOT --host "rs0/mongo-1:27017,mongo-2:27017,mongo-3:27017" --eval "$AUTH"'
function garantir(nome, senha) {
  const d = db.getSiblingDB(nome);
  if (d.getUser(nome)) d.updateUser(nome, { pwd: senha });
  else d.createUser({ user: nome, pwd: senha, roles: [{ role: "readWrite", db: nome }] });
  print("utilizador " + nome + " pronto");
}
garantir("characters", process.env.CHARACTERS_DB_PASSWORD);
garantir("notifications", process.env.NOTIFICATIONS_DB_PASSWORD);'
echo "MongoDB pronto"
