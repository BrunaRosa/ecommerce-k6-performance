import http from 'k6/http';
import { check } from 'k6';
import { BASE_URL } from '../config/env.js';
import { authHeaders, corpoJson } from '../helpers/http.js';
import { registrarResposta, pedidosCriados, valorUltimoPedido } from '../helpers/metrics.js';

// POST /orders  (endpoint candidato a erros sob carga)
export function criarPedido(token) {
  const res = http.post(`${BASE_URL}/orders`, null, {
    headers: authHeaders(token),
    tags: { endpoint: 'pedido_criar' },
  });

  const ok = check(res, {
    'POST /orders: status 201': (r) => r.status === 201,
    'POST /orders: pedido PENDING com total': (r) => {
      const b = corpoJson(r);
      return !!(b && b.status === 'PENDING' && b.total > 0);
    },
  });

  if (ok) {
    pedidosCriados.add(1);
    valorUltimoPedido.add(corpoJson(res).total);
  }
  registrarResposta('pedido_criar', res);
  return res;
}

// GET /orders  (endpoint candidato a erros sob carga)
export function listarPedidos(token) {
  const res = http.get(`${BASE_URL}/orders`, {
    headers: authHeaders(token),
    tags: { endpoint: 'pedidos_listar' },
  });
  check(res, {
    'GET /orders: status 200': (r) => r.status === 200,
    'GET /orders: retornou lista': (r) => {
      const b = corpoJson(r);
      return !!(b && Array.isArray(b.items));
    },
  });
  registrarResposta('pedidos_listar', res);
  return res;
}

// GET /orders/:id
export function obterPedido(token, id) {
  const res = http.get(`${BASE_URL}/orders/${id}`, {
    headers: authHeaders(token),
    tags: { endpoint: 'pedido_detalhar', name: 'GET /orders/:id' },
  });
  check(res, {
    'GET /orders/:id: status 200': (r) => r.status === 200,
    'GET /orders/:id: id confere': (r) => {
      const b = corpoJson(r);
      return !!(b && b.id === id);
    },
  });
  registrarResposta('pedido_detalhar', res);
  return res;
}
