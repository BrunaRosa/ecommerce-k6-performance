// ============================================================================
// Thresholds = critérios de aprovação do teste, baseados no SLO da API:
//   - duração média <= 400 ms
//   - taxa de erros  <= 1% (erros da APLICAÇÃO: HTTP 5xx ou sem resposta)
//
// Os thresholds são definidos por cenário/endpoint (usando as tags `scenario`
// e `endpoint`) para que a falha aponte exatamente QUEM violou o SLO.
// Se algum threshold falha, o k6 termina com exit code 99.
// ============================================================================
import { SLO_AVG_MS, SLO_ERROR_RATE } from './env.js';
import { isSelected } from './scenarios.js';

const media = `avg<${SLO_AVG_MS}`;
const erros = `rate<${SLO_ERROR_RATE}`;

const POR_CENARIO = {
  // Baseline (carga baixa): TUDO deve respeitar o SLO
  jornada_compra: {
    'http_req_duration{scenario:jornada_compra}': [media, 'p(95)<800'],
    'http_req_failed{scenario:jornada_compra}': [erros],
    'erros_aplicacao{scenario:jornada_compra}': [erros],
    'checks{scenario:jornada_compra}': ['rate>0.95'],
  },

  // Sob carga crescente: estes thresholds revelam os endpoints que violam o SLO
  catalogo_aberto: {
    'http_req_duration{scenario:catalogo_aberto,endpoint:produtos_listar}': [media],
    'duracao_produtos_listar{scenario:catalogo_aberto}': [media, 'p(95)<800'],
    'erros_aplicacao{scenario:catalogo_aberto,endpoint:produtos_listar}': [erros],
  },
  busca_aberto: {
    'http_req_duration{scenario:busca_aberto,endpoint:busca_produtos}': [media],
    'duracao_busca_produtos{scenario:busca_aberto}': [media, 'p(95)<800'],
    'erros_aplicacao{scenario:busca_aberto,endpoint:busca_produtos}': [erros],
  },
  pedidos_aberto: {
    'http_req_duration{scenario:pedidos_aberto,endpoint:pedido_criar}': [media],
    'duracao_pedido_criar{scenario:pedidos_aberto}': [media],
    'erros_aplicacao{scenario:pedidos_aberto,endpoint:pedido_criar}': [erros],
    'http_req_duration{scenario:pedidos_aberto,endpoint:pedidos_listar}': [media],
    'duracao_pedidos_listar{scenario:pedidos_aberto}': [media],
    'erros_aplicacao{scenario:pedidos_aberto,endpoint:pedidos_listar}': [erros],
  },
};

export function buildThresholds() {
  const thresholds = {};
  Object.keys(POR_CENARIO).forEach((cenario) => {
    if (isSelected(cenario)) Object.assign(thresholds, POR_CENARIO[cenario]);
  });
  return thresholds;
}
