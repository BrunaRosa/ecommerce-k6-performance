# Testes de Performance de E-commerce

Projeto acadêmico de testes de carga com [k6](https://grafana.com/docs/k6/latest/) para a API **E-commerce Performance Lab**. O teste combina carga de usuários virtuais e geração controlada de throughput para verificar latência, erros e comportamento dos endpoints.

## Estrutura do repositório

O código do teste está dentro da pasta `ecommerce-k6-performance/`:

```text
.
├── README.md
└── ecommerce-k6-performance/
	├── README.md                 # Guia detalhado do projeto
	├── package.json              # Scripts para executar o k6
	├── docs/
	│   └── EVIDENCIAS.md         # Resultados e análise da execução
	└── test/k6/
		├── main.test.js          # Entrada do teste
		├── config/               # Cenários, variáveis e thresholds
		├── flows/                # Jornadas de uso da API
		├── services/             # Requests por recurso/endpoint
		└── reports/               # Dashboard HTML exportado
```

## Pré-requisitos

- [Node.js 18 ou superior](https://nodejs.org/)
- [k6 0.49 ou superior](https://grafana.com/docs/k6/latest/set-up/install-k6/)
- API E-commerce Performance Lab em execução em `http://localhost:3000`

Clone e inicie a API em um terminal separado:

```bash
git clone https://github.com/tiagotaq/ecommerce_performance_lab_api
cd ecommerce_performance_lab_api
npm install
npm start
```

A API mantém os dados em memória. Reinicie-a entre execuções quando precisar começar com estado limpo.

## Executar os testes

Na raiz deste repositório:

```bash
cd ecommerce-k6-performance

# Execução curta para validar o ambiente
npm run k6:smoke

# Cenário baseline
npm run k6:baseline

# Execução completa e exportação do dashboard
npm run k6:full
```

O teste verifica o SLO configurado de **latência média abaixo de 400 ms** e **taxa de erros abaixo de 1%**. Uma falha de threshold pode fazer o k6 terminar com código de saída `99`; isso indica que um critério de desempenho não foi atendido.

## Cenários

- `jornada_compra`: jornada completa de compra com modelo de usuários virtuais.
- `catalogo_aberto`: carga progressiva em `GET /products`.
- `busca_aberto`: carga progressiva em `GET /search/products`.
- `pedidos_aberto`: operações de carrinho e pedidos, incluindo `POST /orders` e `GET /orders`.

Os cenários de carga aberta controlam a taxa de chegada de iterações. Os limites de carga, dados e thresholds podem ser configurados por variáveis de ambiente; veja o [README detalhado](ecommerce-k6-performance/README.md).

## Relatórios e evidências

O comando `npm run k6:full` gera o dashboard em [`ecommerce-k6-performance/test/k6/reports/dashboard.html`](ecommerce-k6-performance/test/k6/reports/dashboard.html). A análise dos endpoints, requests reproduzíveis e métricas observadas está em [`ecommerce-k6-performance/docs/EVIDENCIAS.md`](ecommerce-k6-performance/docs/EVIDENCIAS.md).
