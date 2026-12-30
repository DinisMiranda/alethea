#!/bin/sh
# Corre uma vez, no primeiro primário. Database per service: cada serviço tem a sua base de
# dados e o seu utilizador, e não consegue ligar-se às bases de dados dos outros.
# As passwords são geradas pelo deploy-swarm.sh (hexadecimal); não podem ter plicas.
# A base de dados dice fica em último: é por ela que o deploy-swarm.sh (garantir_bd) sabe que isto acabou.
set -eu
psql -v ON_ERROR_STOP=1 -d postgres <<SQL
REVOKE CONNECT ON DATABASE postgres FROM PUBLIC;
CREATE ROLE auth LOGIN PASSWORD '${AUTH_DB_PASSWORD}';
CREATE ROLE campaigns LOGIN PASSWORD '${CAMPAIGNS_DB_PASSWORD}';
CREATE ROLE dice LOGIN PASSWORD '${DICE_DB_PASSWORD}';
CREATE ROLE realtime LOGIN PASSWORD '${REALTIME_DB_PASSWORD}';
CREATE DATABASE auth OWNER auth;
CREATE DATABASE campaigns OWNER campaigns;
CREATE DATABASE realtime OWNER realtime;
CREATE DATABASE dice OWNER dice;
REVOKE CONNECT ON DATABASE auth FROM PUBLIC;
REVOKE CONNECT ON DATABASE campaigns FROM PUBLIC;
REVOKE CONNECT ON DATABASE dice FROM PUBLIC;
REVOKE CONNECT ON DATABASE realtime FROM PUBLIC;
SQL
