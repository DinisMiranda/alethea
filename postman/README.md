# Coleção Postman

`Alethea.postman_collection.json` tem os pedidos de todos os serviços, sempre através do gateway (`{{baseUrl}}`, por omissão `http://localhost:8080`).

## Como usar

1. Arranca o backend: `npm run dev:backend`.
2. Importa a coleção e o ambiente `Alethea.local.postman_environment.json` no Postman.
3. Corre a coleção no **Runner**, pela ordem das pastas, com **Delay** de 50 ms. Sem essa pausa, os pedidos podem passar o limite de 30 por segundo do gateway e falhar com 503.

O primeiro pedido cria um utilizador de teste com nome aleatório e guarda o token. Os pedidos seguintes guardam os ids (`campaignId`, `characterId`, `rollId`, …) em variáveis da coleção, por isso não é preciso copiar nada à mão. A pasta **Limpeza** apaga o que foi criado.

## Pastas

| Pasta | O que mostra |
|---|---|
| Saúde | O gateway responde |
| Auth | Registo, login, chave pública do JWT, perfil |
| Campanhas | CRUD, código de entrada, convites (chamada síncrona ao Auth), sessões e presenças |
| Notas | CRUD de notas, pessoais ou da campanha |
| Personagens (REST) | Fichas, recursos (PV/PE/SAN), perícias, rituais e armas |
| Personagens (GraphQL) | A mesma ficha pedida com campos diferentes para a Home, a ficha e os dados |
| Dados | Lançamentos livres, com vantagem, a partir da ficha e com erro; fórmulas |
| Notificações | Avisos gerados pelos eventos (convite, sessão agendada, lançamento) |
| Limpeza | Apaga personagem, sessão, campanha e conta (evento `utilizador.eliminado`) |
