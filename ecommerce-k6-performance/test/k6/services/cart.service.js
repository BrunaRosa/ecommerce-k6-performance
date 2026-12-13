import http from 'k6/http';
import { check } from 'k6';
import { BASE_URL } from '../config/env.js';
import { authHeaders } from '../helpers/http.js';
import { registrarResposta } from '../helpers/metrics.js';

export function adicionarItem(token, productId, quantity) {
  const res = http.post(`${BASE_URL}/cart/items`, JSON.stringify({ productId, quantity }), {
    headers: authHeaders(token),
    tags: { endpoint: 'carrinho_adicionar' },
  });
  check(res, {
    'POST /cart/items: status 201': (r) => r.status === 201,
  });
  registrarResposta('carrinho_adicionar', res);
  return res;
}
