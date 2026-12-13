// ============================================================================
// MÉTRICAS CUSTOMIZADAS (os 4 tipos do k6: Trend, Rate, Counter e Gauge)
// As métricas nativas (http_req_duration etc.) misturam todos os endpoints;
// as customizadas permitem medir e aplicar thresholds POR endpoint.
// ============================================================================
import { Trend, Rate, Counter, Gauge } from 'k6/metrics';

// Trend: distribuição de valores (avg, p95...). `true` = valores em milissegundos
export const duracaoProdutosListar = new Trend('duracao_produtos_listar', true);
export const duracaoBuscaProdutos = new Trend('duracao_busca_produtos', true);
export const duracaoPedidoCriar = new Trend('duracao_pedido_criar', true);
export const duracaoPedidosListar = new Trend('duracao_pedidos_listar', true);

// Rate: percentual de ocorrências. Aqui = % de ERROS DA APLICAÇÃO (5xx / sem
// resposta). Diferente de http_req_failed, NÃO conta 4xx causados pelo teste.
export const errosAplicacao = new Rate('erros_aplicacao');

// Counter: contadores acumulados
export const pedidosCriados = new Counter('pedidos_criados');
export const usuariosCadastrados = new Counter('usuarios_cadastrados');

// Gauge: guarda o último valor observado
export const valorUltimoPedido = new Gauge('valor_ultimo_pedido');

const TRENDS_POR_ENDPOINT = {
  produtos_listar: duracaoProdutosListar,
  busca_produtos: duracaoBuscaProdutos,
  pedido_criar: duracaoPedidoCriar,
  pedidos_listar: duracaoPedidosListar,
};

// Alimenta as métricas customizadas com o resultado de uma request.
// A tag `endpoint` permite criar thresholds/filtros por endpoint.
export function registrarResposta(endpoint, res) {
  const tags = { endpoint };
  const trend = TRENDS_POR_ENDPOINT[endpoint];
  if (trend) trend.add(res.timings.duration, tags);

  const erroDaAplicacao = res.status >= 500 || res.status === 0;
  errosAplicacao.add(erroDaAplicacao, tags);
}
