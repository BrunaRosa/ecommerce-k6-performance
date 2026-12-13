import http from 'k6/http';
import { check } from 'k6';
import { BASE_URL } from '../config/env.js';
import { corpoJson } from '../helpers/http.js';
import { registrarResposta } from '../helpers/metrics.js';

function querystring(params) {
  return Object.keys(params)
    .filter((k) => params[k] !== undefined && params[k] !== null)
    .map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(params[k])}`)
    .join('&');
}

// GET /products  (endpoint candidato a lentidão sob carga)
export function listarProdutos(params = {}) {
  const res = http.get(`${BASE_URL}/products?${querystring(params)}`, {
    tags: { endpoint: 'produtos_listar' },
  });
  check(res, {
    'GET /products: status 200': (r) => r.status === 200,
    'GET /products: retornou lista de itens': (r) => {
      const b = corpoJson(r);
      return !!(b && Array.isArray(b.items));
    },
  });
  registrarResposta('produtos_listar', res);
  return res;
}

// GET /products/:id  (tag `name` agrupa todas as URLs dinâmicas numa só)
export function detalharProduto(id) {
  const res = http.get(`${BASE_URL}/products/${id}`, {
    tags: { endpoint: 'produto_detalhar', name: 'GET /products/:id' },
  });
  check(res, {
    'GET /products/:id: status 200': (r) => r.status === 200,
    'GET /products/:id: id confere': (r) => {
      const b = corpoJson(r);
      return !!(b && b.id === id);
    },
  });
  registrarResposta('produto_detalhar', res);
  return res;
}

// GET /search/products  (endpoint candidato a lentidão sob carga)
// `termo` vem da massa de dados externa: { q, minPrice?, maxPrice? }
export function buscarProdutos(termo) {
  const res = http.get(
    `${BASE_URL}/search/products?${querystring({
      q: termo.q,
      minPrice: termo.minPrice,
      maxPrice: termo.maxPrice,
      limit: 20,
    })}`,
    { tags: { endpoint: 'busca_produtos' } }
  );
  check(res, {
    'GET /search/products: status 200': (r) => r.status === 200,
    'GET /search/products: retornou paginação': (r) => {
      const b = corpoJson(r);
      return !!(b && Array.isArray(b.items) && b.page === 1);
    },
  });
  registrarResposta('busca_produtos', res);
  return res;
}
