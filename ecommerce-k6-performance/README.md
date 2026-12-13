# Desafio de Testes de Performance com k6 — E-commerce Performance Lab API

Projeto de teste de carga com **k6** para a API
[ecommerce_performance_lab_api](https://github.com/tiagotaq/ecommerce_performance_lab_api).
O teste aplica carga em modelo **fechado** (usuários virtuais) e **aberto**
(throughput) e verifica o **SLO** da API: duração média ≤ **400 ms** e erros ≤ **1%**.

## Estrutura

```
test/k6/
├── main.test.js            # options, setup() e export das funções dos cenários
├── shared-data.js          # SharedArray (massa de dados externa)
├── config/
│   ├── env.js              # variáveis de ambiente
│   ├── scenarios.js        # cenários (modelo fechado e aberto) + stages
│   └── thresholds.js       # thresholds do SLO por cenário/endpoint
├── data/
│   ├── users.json          # 50 usuários pré-cadastrados na API
│   └── search-terms.json   # termos de busca (+ filtros de preço)
├── helpers/                # métricas customizadas, gerador de dados, think time, http
├── services/               # uma função por endpoint, com checks e métricas
├── flows/                  # jornadas executadas pelos cenários
└── reports/                # saída do web dashboard (dashboard.html)
```

## Como executar

**Pré-requisitos:** [Node.js 18+](https://nodejs.org) e [k6 ≥ 0.49](https://grafana.com/docs/k6/latest/set-up/install-k6/) (o web dashboard é nativo a partir dessa versão).

**1. Subir a API** (em outro terminal):

```bash
git clone https://github.com/tiagotaq/ecommerce_performance_lab_api
cd ecommerce_performance_lab_api
npm install
npm start          # http://localhost:3000
```

> A API guarda tudo em memória. **Reinicie-a (`Ctrl+C` e `npm start`) antes de cada execução** para começar do estado limpo.

**2. Rodar o teste** (na raiz deste projeto):

```bash
# Validação rápida do script (~1 min)
k6 run -e PROFILE=smoke test/k6/main.test.js

# Teste completo (~8 min) + exporta o web dashboard em HTML
k6 run --out web-dashboard=export=test/k6/reports/dashboard.html test/k6/main.test.js
```

Durante a execução o dashboard ao vivo fica em <http://localhost:5665>.
Ao final, o arquivo `test/k6/reports/dashboard.html` é gerado (entregável).
O mesmo está disponível via `npm run k6:smoke` / `npm run k6:full`.

**Variáveis de ambiente disponíveis** (todas opcionais):

| Variável | Padrão | Descrição |
|---|---|---|
| `BASE_URL` | `http://localhost:3000` | URL da API |
| `PROFILE` | `full` | `full` ou `smoke` (versão curta) |
| `SCENARIOS` | *(todos)* | Cenários a rodar: `jornada_compra,catalogo_aberto,busca_aberto,pedidos_aberto` |
| `VUS` | `5` | Máx. de VUs do modelo fechado |
| `RATE_FACTOR` | `1` | Multiplicador do throughput do modelo aberto (use `0.5` em máquinas fracas) |
| `THINK_TIME_MIN` / `THINK_TIME_MAX` | `1` / `3` | Think time em segundos |
| `SLO_AVG_MS` / `SLO_ERROR_RATE` | `400` / `0.01` | Limites do SLO |

Exemplos:

```bash
k6 run -e BASE_URL=http://localhost:3000 -e SCENARIOS=jornada_compra test/k6/main.test.js
k6 run -e SCENARIOS=pedidos_aberto -e RATE_FACTOR=0.5 test/k6/main.test.js
```

> **Exit code 99 é esperado.** Os thresholds representam o SLO; quando a API
> o viola sob carga, o k6 marca o threshold como falho (✗) e termina com código 99.
> É exatamente assim que o teste "acusa" os endpoints com problema.

## Cenários executados

Executam **em sequência** (o `startTime` é calculado automaticamente), porque a
API degrada conforme o total de req/s que recebe: isolar os cenários permite
atribuir a lentidão/erro ao endpoint certo.

| Cenário | Modelo | Executor | O que faz |
|---|---|---|---|
| `jornada_compra` | Fechado | `ramping-vus` | Cadastro → login → produtos → detalhe → busca → carrinho → pedido → histórico, com 5 VUs. **Baseline:** tudo deve respeitar o SLO. |
| `catalogo_aberto` | Aberto | `ramping-arrival-rate` | `GET /products` a 20 → 50 → 80 → 110 req/s |
| `busca_aberto` | Aberto | `ramping-arrival-rate` | `GET /search/products` a 30 → 55 → 70 → 90 req/s |
| `pedidos_aberto` | Aberto | `ramping-arrival-rate` | Carrinho + `POST /orders` + `GET /orders` a 2 → 5 → 10 → 15 → 22 iterações/s (6 → 66 req/s) |

---

## Onde cada conceito foi aplicado

### 1. Rampup e Rampdown (stages)
`test/k6/config/scenarios.js` — funções `stagesFechado()` e `stagesAberto()`.
No modelo fechado: sobe 0→5 VUs em 20s, mantém 40s e desce a 0 em 10s. No modelo aberto cada nível
de throughput tem uma rampa de subida de 5s + patamar de 15s, e o último stage desce a 0 (rampdown).

```js
{ duration: '20s', target: alvo },  // ramp-up
{ duration: '40s', target: alvo },  // patamar
{ duration: '10s', target: 0 },     // ramp-down
```

### 2. Think Time (sleep)
`test/k6/helpers/think-time.js` — função `thinkTime()` (usa `sleep()` com valor aleatório entre `THINK_TIME_MIN` e `THINK_TIME_MAX`).
É chamada entre cada passo da jornada em `test/k6/flows/jornada-compra.flow.js`.
Nos cenários de **modelo aberto não há think time de propósito**: o ritmo de chegada é ditado pelo
throughput configurado, e dormir apenas ocuparia VUs sem alterar a taxa de requisições.

### 3. Checks
Em todas as funções de `test/k6/services/*.service.js`. Cada request valida **status** e
**conteúdo do corpo**, por exemplo (`order.service.js`):

```js
check(res, {
  'POST /orders: status 201': (r) => r.status === 201,
  'POST /orders: pedido PENDING com total': (r) => { const b = corpoJson(r); return !!(b && b.status === 'PENDING' && b.total > 0); },
});
```

### 4. Thresholds
`test/k6/config/thresholds.js`. Implementam o SLO (`avg<400` e `rate<0.01`) **por cenário e por endpoint**
usando sub-métricas com tags (ex.: `http_req_duration{scenario:busca_aberto,endpoint:busca_produtos}`),
além de `checks` > 95% e `p(95)<800` no baseline. Quando falham, apontam exatamente qual endpoint violou o SLO.

### 5. Geração dinâmica de dados
`test/k6/helpers/data-generator.js` — `gerarUsuario()` monta nome e e-mail únicos combinando
timestamp + id do VU + nº da iteração + sufixo aleatório. Usado no cadastro (`POST /auth/register`) em
`jornada-compra.flow.js`, de modo que o teste nunca esbarra em "e-mail já cadastrado" (409).

### 6. Reaproveitamento de dados de outra request
- **Token JWT:** o `login()` (`auth.service.js`) devolve o `token`, que é enviado no header `Authorization: Bearer` das requests seguintes (`authHeaders()` em `helpers/http.js`).
- **ID de produto:** `jornada-compra.flow.js` lê `items[]` da resposta de `GET /products` e usa o `id` escolhido no detalhe e no carrinho.
- **ID do pedido:** o `id` retornado por `POST /orders` é usado em `GET /orders/:id`.

### 7. Variáveis de ambiente
`test/k6/config/env.js` lê `__ENV.*` (`BASE_URL`, `PROFILE`, `SCENARIOS`, `VUS`, `RATE_FACTOR`,
`THINK_TIME_*`, `SLO_*`), todas com valor padrão. Passadas via `-e NOME=valor` (ver tabela acima).

### 8. Massa de dados externa com SharedArray (Data Driven Test)
`test/k6/shared-data.js` carrega `data/users.json` e `data/search-terms.json` com `SharedArray`
(memória compartilhada entre VUs).
- `USUARIOS` → usados no `setup()` para autenticar cada usuário (`main.test.js`).
- `TERMOS_BUSCA` → cada iteração de `busca.flow.js` consome um termo diferente (`iterationInTest % length`) e `jornada-compra.flow.js` sorteia um termo.

### 9. Função setup
`main.test.js` — `setup()` roda uma única vez: valida que a API está no ar (`GET /status`),
faz login dos 50 usuários da massa de dados e **retorna os tokens**, que chegam como parâmetro
`data` em `pedidosAberto(data)` (`flows/pedidos.flow.js`). Assim não há login a cada iteração.

### 10. Métricas customizadas
`test/k6/helpers/metrics.js`, os quatro tipos do k6:

| Tipo | Métrica | Uso |
|---|---|---|
| Trend | `duracao_produtos_listar`, `duracao_busca_produtos`, `duracao_pedido_criar`, `duracao_pedidos_listar` | Duração por endpoint (avg, p95…) |
| Rate | `erros_aplicacao` | % de erros **da aplicação** (5xx/sem resposta), com tag `endpoint`. Não conta 4xx causados pelo teste, como pede o SLO |
| Counter | `pedidos_criados`, `usuarios_cadastrados` | Volume de negócio |
| Gauge | `valor_ultimo_pedido` | Total do último pedido criado |

A função `registrarResposta()` alimenta as métricas e é chamada em todos os services.

### 11. Carga com modelo fechado (VUs)
Cenário `jornada_compra` em `config/scenarios.js`, executor **`ramping-vus`**: a carga é definida pela
quantidade de usuários virtuais (5) e o throughput resultante depende do tempo de resposta + think time.

### 12. Carga com modelo aberto (throughput)
Cenários `catalogo_aberto`, `busca_aberto` e `pedidos_aberto`, executor **`ramping-arrival-rate`**:
a carga é definida em iterações por segundo (`timeUnit: '1s'`), independentemente da latência da API.
`preAllocatedVUs`/`maxVUs` garantem VUs suficientes para manter a taxa quando a API fica lenta.

### 13. Modularização
Separação em camadas: `config/` (env, cenários, thresholds) → `flows/` (jornadas) → `services/`
(um módulo por recurso da API, com checks e métricas) → `helpers/` (métricas, gerador de dados,
think time, http). Cada módulo usa `import/export`; `main.test.js` apenas monta tudo.

---

## Bônus: endpoints fora do SLO

O teste foi desenhado para expor os endpoints da API que degradam sob carga:

| Endpoint | Cenário que o exercita | Sintoma investigado |
|---|---|---|
| `GET /products` | `catalogo_aberto` | Latência média acima de 400 ms conforme o throughput cresce |
| `GET /search/products` | `busca_aberto` | Latência média acima de 400 ms a partir de certo throughput |
| `POST /orders` | `pedidos_aberto` | Taxa de erros 5xx acima de 1% |
| `GET /orders` | `pedidos_aberto` | Taxa de erros 5xx acima de 1% |

As evidências (prints do terminal e do dashboard, valores medidos, request e trecho de código do
teste) estão em **[`docs/EVIDENCIAS.md`](docs/EVIDENCIAS.md)**.

## Observações

- O `main.test.js` também aceita `-e PROFILE=smoke` para uma execução curta (útil para validar o ambiente).
- Se o computador não sustentar o `maxVUs` dos cenários abertos, o k6 exibe `dropped_iterations`; reduza com `-e RATE_FACTOR=0.5`.
