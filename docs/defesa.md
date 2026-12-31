# Defesa de SIC: guião e perguntas

A defesa (12–13 de janeiro) pede quatro coisas: **chamadas à API**, **escala com o Docker Swarm**, **simulação de uma falha** e as **páginas do Swagger**. Este guia tem a ordem da demonstração, uma explicação curta de cada componente e as perguntas mais prováveis, com respostas baseadas no código.

## 1. Antes de entrar (30 minutos antes)

1. Liga o Docker Desktop e confirma que tem memória para o stack (8 GB atribuídos chegam) Com 4 GB, os serviços arrancam, mas o Docker acaba por bloquear: um portátil com 8 GB de memória no total não serve para a demonstração.
   O `deploy-swarm.sh` precisa de internet para construir as imagens. Faz o deploy antes de sair de casa e não contes com a rede da sala.
2. Se a porta 8080 estiver ocupada (por exemplo, pelo Adminer de outro projeto), pára o que a ocupa, ou usa outra porta no deploy (`GATEWAY_PORT=8088`) e no Postman (`baseUrl`).
3. Faz o deploy e espera que acabe (1 a 3 minutos):
   ```bash
   ./infra/scripts/deploy-swarm.sh
   docker stack services alethea        # todas as réplicas certas (os *-init ficam 0/1: são jobs que já terminaram)
   ```
4. Abre os separadores:
   - Swagger em `http://localhost:8080/api/auth/docs` (e `campaigns`, `characters`, `combates`, `dice`, `notifications`);
   - Grafana em `http://localhost:3001`, painel «Alethea · Logs";
   - painel do RabbitMQ em `http://localhost:15672`;
   - estado do proxy em `http://localhost:8404`.
   As palavras-passe estão em `infra/secrets/swarm.env`.
5. No Postman, importa a coleção e o ambiente de `postman/` e aponta o `baseUrl` para o gateway. No Runner, usa um **Delay** de 50 ms.
6. Corre uma vez `npm run test:api` (com `API=http://localhost:8080` se mudares a porta) para confirmar que está tudo a responder.

## 2. Guião da demonstração (cerca de 12 minutos)

| # | O que mostrar | Comando ou sítio | O que dizer |
|---|---|---|---|
| 1 | Arquitetura | Figura de topologia (`docs/ARQUITETURA.md` ou relatório) | 6 serviços por capacidade de negócio, um gateway, eventos no RabbitMQ; no Swarm tudo tem réplicas e os dados são clusters de 3 nós |
| 2 | Stack a correr | `docker stack services alethea` | Gateway 2, serviços 2, Dados 3; PostgreSQL, MongoDB e RabbitMQ com 3 nós cada |
| 3 | Registo e login | Postman, pasta Auth | O Auth devolve um JWT RS256; os outros serviços validam-no sozinhos, com a chave pública |
| 4 | Chamadas à API | Postman: criar campanha, criar personagem, lançar dados da ficha | O lançamento passa por 3 serviços: Dados → Campanhas (é membro?) → Personagens (GraphQL) e publica `dado.lancado` |
| 5 | GraphQL | Postman, pasta Personagens (GraphQL) | Cada cliente pede só os campos de que precisa |
| 6 | Swagger | `/api/<serviço>/docs` | Um por serviço, através do gateway; no Python é gerado pelo FastAPI |
| 7 | Escala | `./infra/scripts/demo-escala.sh dice 6` | 30 pedidos repartidos 10/10/10, depois 5×6; o cabeçalho `X-Instance` diz que réplica respondeu; não mudei configuração nenhuma |
| 8 | Falha de um serviço | `./infra/scripts/demo-falha.sh servico` | Mato uma réplica com pedidos a chegar: 0 falhados; o Swarm cria outra sozinho |
| 9 | (se houver tempo) Falha de uma base de dados | `./infra/scripts/demo-falha.sh postgres` | O Patroni promove uma réplica em segundos; o HAProxy segue o novo primário; ~1 pedido falha no momento exato da troca |
| 10 | Logs | Grafana, filtrar por `X-Request-Id` | Um pedido seguido por vários serviços; o gráfico de avisos mostra a falha e a recuperação |

Dica: durante o passo 8 ou 9, deixa o Grafana visível ao lado do terminal.

## 3. Cada componente em 30 segundos

- **API Gateway (Nginx, 2 réplicas):** único ponto de entrada. Encaminha `/api/<serviço>` para o serviço certo pelo DNS do Swarm, limita a 30 pedidos/s por IP, gera o `X-Request-Id` e bloqueia `/internal/*`.
- **Routing mesh:** a porta 8080 é aceite em qualquer nó do Swarm e vai para uma réplica viva do gateway. Por isso o ponto de entrada é único, mas não depende de uma só instância.
- **IP virtual (VIP) de um serviço:** o nome `campaigns` resolve para um IP virtual; o Swarm reparte as ligações pelas réplicas e retira as que morrem ou falham o healthcheck.
- **Overlay network:** rede virtual entre contentores, mesmo em máquinas diferentes. Há quatro: `edge` (gateway e serviços), `dados` (serviços, proxy, MongoDB e RabbitMQ), `pg` (proxy, PostgreSQL e etcd) e `logs`. O gateway não chega às bases de dados.
- **Docker secrets:** ficheiros cifrados no Swarm, montados em `/run/secrets` só nos serviços que os pedem (chaves JWT, keyfile do MongoDB, palavras-passe). Não aparecem em `docker inspect` nem no Git.
- **Patroni + etcd:** o Patroni gere cada nó do PostgreSQL; quem é primário fica escrito no etcd com um prazo de 12 s. Se o primário deixar de o renovar, uma réplica é promovida. O etcd tem 3 nós porque precisa de maioria.
- **HAProxy (proxy interno, 2 réplicas):** pergunta a cada nó do PostgreSQL `GET /primary` a cada segundo e só envia ligações ao primário. Também reparte as ligações ao RabbitMQ pelos nós vivos.
- **Replica set do MongoDB:** 3 nós, um primário; se cair, os outros elegem outro em segundos e o driver segue-o sozinho.
- **RabbitMQ com filas quorum:** cada fila está replicada nos 3 nós (Raft) e continua a funcionar com 2. Os serviços voltam a ligar-se a outro nó e reenviam os eventos pendentes.
- **Loki, Alloy e Grafana:** os serviços escrevem JSON no stdout; o Alloy recolhe os logs dos contentores, o Loki guarda-os e o Grafana mostra-os.
- **`/live` e `/health`:** o `/live` só diz que o processo responde e é o que o Swarm usa; o `/health` também testa a base de dados. Se o Swarm usasse o `/health`, matava réplicas sãs durante uma troca de primário.
- **`start-first` e rollback:** numa atualização, o Swarm arranca a réplica nova antes de parar a antiga, uma de cada vez; se a nova falhar, volta à versão anterior sozinho.

## 4. Perguntas prováveis

**Porquê microserviços e não um monólito?**
Para escalar e falhar por partes: o Dados, o mais usado numa sessão, tem 3 réplicas; se o Personagens cair, as campanhas e os lançamentos livres continuam. Também permitiu usar Python e MongoDB onde fazem sentido. Para o volume real da Alethea, um monólito chegava; os microserviços justificam-se pelos objetivos da cadeira e pela divisão de trabalho.

**Como dividiram os serviços?**
Por capacidade de negócio, seguindo os menus da app: contas, campanhas (com sessões e notas), personagens, dados e notificações. Dados que mudam juntos ficam juntos; cada serviço é dono da sua base de dados.

**Porquê JWT com RS256 e não HS256?**
Com RS256, só o Auth tem a chave privada para assinar; os outros serviços só têm a pública, que não permite criar tokens. Com HS256, todos teriam o mesmo segredo e qualquer serviço comprometido poderia forjar tokens. E como validam localmente, o Auth não é chamado em cada pedido. O token expira em 7 dias e as palavras-passe ficam com hash bcrypt.

**Porquê uma base de dados por serviço, se partilham o cluster?**
Cada serviço tem a sua base de dados e o seu utilizador, sem permissão para ligar às dos outros (`REVOKE CONNECT ... FROM PUBLIC`). Nenhum depende do esquema de outro; só se fala por API ou eventos. O cluster é partilhado para caber num portátil; em produção poderiam ser clusters separados sem mudar código.

**Quando usam chamadas síncronas e quando usam eventos?**
Síncrono só quando a resposta é precisa para continuar: confirmar que o convidado existe, que o jogador é membro, ler a ficha para lançar. Eventos para o que pode acontecer depois: avisos e limpezas (`utilizador.eliminado`, `dado.lancado`…).

**O que acontece se um serviço chamado não responder?**
O `callService` tem um tempo limite de 2 s e uma nova tentativa; depois o pedido termina com 503 e uma mensagem clara. A réplica não fica presa e a falha não se espalha.

**E se o Notificações estiver em baixo quando há um evento?**
A mensagem fica na fila durável dele no RabbitMQ e é entregue quando voltar. O índice único `userId + eventId` evita avisos duplicados se a mesma mensagem chegar duas vezes.

**Como garantem a consistência ao eliminar uma conta?**
Consistência eventual: o Auth apaga a conta e publica `utilizador.eliminado`; cada serviço apaga os seus dados. Não há transações distribuídas.

**O que faz o `docker service scale`?**
Muda o número de réplicas pretendido; o Swarm cria ou remove contentores até lá chegar. As réplicas novas entram no VIP assim que passam o healthcheck. Funciona porque os serviços não guardam estado em memória.

**Que pontos únicos de falha existem?**
Na aplicação, nenhum: gateway, serviços e proxy têm 2 ou mais réplicas; PostgreSQL, MongoDB, RabbitMQ e etcd têm 3 nós. O que fica: a própria máquina, porque a demonstração corre num Swarm de um nó (o stack está pronto para vários); e o Loki, que tem uma instância mas não está no caminho dos pedidos.

**Porquê 3 nós e não 2?**
Os clusters decidem por maioria. Com 2, se um cair o outro não sabe se é ele ou a rede que falhou; com 3, os 2 que ficam são maioria e continuam.

**Porque é que um pedido falha quando cai o primário do PostgreSQL?**
Uma escrita que chega no momento exato da troca não tem primário a quem ir. A eleição demora alguns segundos (prazo de 12 s no etcd); medimos 1 falha em 102 pedidos. O cliente recebe um erro e pode repetir.

**Os eventos podem perder-se?**
Os publicadores pedem confirmação ao broker e reenviam os que não forem confirmados. As filas são duráveis e replicadas. Ficam dois casos: os eventos pendentes estão em memória (se a réplica morrer antes de religar, perdem-se) e uma mensagem que falhe duas vezes no consumidor é descartada e fica nos logs (não há dead letter queue).

**Para que serve o GraphQL nas Personagens?**
A ficha é grande e cada cliente precisa de uma parte: a Home só o nome e o avatar, o serviço de Dados só um atributo e o bónus de uma perícia. O GraphQL evita enviar a ficha inteira; o REST continua para criar, atualizar e eliminar.

**Para que serve o rate limit no gateway?**
Proteger os serviços de abusos ou de um cliente com um ciclo infinito: 30 pedidos/s por IP, com uma margem (burst) por rota. Acima disso o gateway responde 503 sem chegar aos serviços.

**Como seguem um pedido que passa por vários serviços?**
O gateway gera o `X-Request-Id` e passa-o; cada serviço escreve-o nos seus logs. No Grafana filtra-se por esse id e vê-se o percurso todo.

**Como é feito o deploy sem paragem?**
`update_config` com `order: start-first`, `parallelism: 1` e `failure_action: rollback`: uma réplica de cada vez, a nova arranca antes de a antiga parar, e se falhar o Swarm volta atrás.

**Como testaram?**
Testes unitários por serviço (vitest e pytest), a coleção Postman com 113 pedidos e 137 verificações (corre no CI em cada push) e scripts de falha e de escala contra o Swarm.

**E se duas pessoas mexerem no mesmo combate ao mesmo tempo?**
Cada escrita leva a versão que o cliente leu. O serviço bloqueia a linha do combate no PostgreSQL e compara: a primeira entra, as outras recebem `409` e leem de novo. Funciona com várias réplicas, porque o bloqueio está na base de dados.

**Como chega uma mudança a jogadores ligados a réplicas diferentes?**
Cada réplica do serviço Tempo real tem uma fila exclusiva no RabbitMQ. Quem trata a escrita publica `combate.atualizado`; todas recebem e enviam o combate às ligações que têm. Se uma réplica cair, os clientes voltam a ligar-se a outra. O script `infra/scripts/medir-latencia.mjs` mostra a latência ao vivo.

**O que fariam a seguir?**
Um Swarm com 3 máquinas, uma dead letter queue para eventos que falham e guardar os eventos pendentes em disco.

## 5. Se algo correr mal na demonstração

| Sintoma | O que fazer |
|---|---|
| `deploy-swarm.sh` diz que uma porta está ocupada | `GATEWAY_PORT=8088 ./infra/scripts/deploy-swarm.sh` e muda o `baseUrl` do Postman |
| Um serviço fica em `0/2` | `docker service ps alethea_<serviço> --no-trunc` mostra o erro; `docker service logs alethea_<serviço>` |
| Pedidos dão 503 logo a seguir ao deploy | Os serviços ainda estão a ligar-se às bases de dados; espera 30 s |
| O Runner do Postman dá alguns 503 | Os pedidos passaram o limite de 30 por segundo do gateway: põe **Delay** a 50 ms no Runner e corre outra vez. `npm run test:api` já tem essa pausa |
| `demo-falha.sh postgres` diz que não há primário | Há uma eleição a decorrer; espera uns segundos e repete |
| Login falha no script de demonstração | A conta de demonstração tem outra palavra-passe: confirma `DEMO_PASS` em `infra/secrets/swarm.env` |
| Tudo estranho | `docker stack rm alethea`, espera 20 s e volta a fazer o deploy (os volumes mantêm os dados) |

## 6. Preparação nas próximas semanas

- [ ] Ler `docs/ARQUITETURA.md` e o relatório final de uma ponta à outra.
- [ ] Ensaiar o guião da secção 2 com o cronómetro, pelo menos duas vezes, num deploy feito de raiz.
- [ ] Cada elemento do grupo responde em voz alta às perguntas da secção 4 sem ler.
- [ ] Abrir no editor os ficheiros que podem pedir para mostrar: `gateway/nginx.conf`, `infra/stack.yml` (secção dos serviços), `services/*/src/lib/http.js` (`callService`), `services/campaigns/src/lib/events.js` e `services/auth/src/services/tokenService.js`.
- [ ] Na véspera: deploy completo, `npm run test:api` e as duas demonstrações.
