// ============================================================================
// Ponto de entrada do teste de performance - E-commerce Performance Lab API
//   k6 run test/k6/main.test.js
// ============================================================================
import http from 'k6/http';
import { buildScenarios, isSelected } from './config/scenarios.js';
import { buildThresholds } from './config/thresholds.js';
import { BASE_URL } from './config/env.js';
import { USUARIOS } from './shared-data.js';
import { login } from './services/auth.service.js';

// As funções referenciadas por `exec:` em cada cenário precisam ser exportadas
export { jornadaCompra } from './flows/jornada-compra.flow.js';
export { catalogoAberto } from './flows/catalogo.flow.js';
export { buscaAberto } from './flows/busca.flow.js';
export { pedidosAberto } from './flows/pedidos.flow.js';

export const options = {
  scenarios: buildScenarios(),
  thresholds: buildThresholds(),
  summaryTrendStats: ['avg', 'min', 'med', 'max', 'p(90)', 'p(95)', 'p(99)'],
};

// ============================================================================
// SETUP: executa UMA vez antes dos cenários.
//  - valida se a API está no ar (falha rápido, em vez de gerar milhares de erros)
//  - autentica todos os usuários da massa de dados e devolve os tokens, que são
//    entregues como parâmetro (`data`) às funções dos cenários
// ============================================================================
export function setup() {
  const status = http.get(`${BASE_URL}/status`, { tags: { endpoint: 'status_setup' } });
  if (status.status !== 200) {
    throw new Error(`API indisponível em ${BASE_URL} (status ${status.status}). Rode "npm start" na API.`);
  }

  const tokens = [];
  if (isSelected('pedidos_aberto')) {
    for (let i = 0; i < USUARIOS.length; i++) {
      const token = login(USUARIOS[i].email, USUARIOS[i].password, 'auth_login_setup');
      if (token) tokens.push(token);
    }
    if (tokens.length === 0) throw new Error('Setup não conseguiu autenticar nenhum usuário.');
  }

  return { tokens };
}
