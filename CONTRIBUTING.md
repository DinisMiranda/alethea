# Como contribuir

## Branches

- `main` está sempre estável e é o que se apresenta aos professores.
- Cada tarefa tem o seu branch, criado a partir de `main`:
  - `feat/<area>-<descricao>` para funcionalidades (ex.: `feat/mobile-ecra-login`)
  - `fix/<area>-<descricao>` para correções
  - `docs/<descricao>` para documentação
- O trabalho entra em `main` por Pull Request, revisto por outro elemento do grupo.

## Commits

Seguimos [Conventional Commits](https://www.conventionalcommits.org/pt-br/v1.0.0/), com o âmbito a indicar a parte do projeto:

```
feat(mobile): ecrã de login
fix(dice): fórmulas com modificador negativo
docs(sic): diagrama de sequência do lançamento de dados
chore(infra): réplicas do gateway no stack
```

Âmbitos: `mobile`, `tokens`, `auth`, `campaigns`, `characters`, `dice`, `notifications`, `realtime`, `gateway`, `infra`, `docs`.

## Antes de abrir um Pull Request

- `npm run typecheck` e `npm run lint` sem erros.
- Testes do serviço que mudaste a passar.
- Se mudaste uma rota, atualiza o Swagger e a coleção Postman.
- Na app, usa sempre os tokens de `packages/tokens`: nada de cores ou tamanhos escritos à mão.
