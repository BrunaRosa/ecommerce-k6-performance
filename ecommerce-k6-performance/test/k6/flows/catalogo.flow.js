// MODELO ABERTO - 1 request (GET /products) por iteração => iterações/s = req/s
import { listarProdutos } from '../services/product.service.js';
import { aleatorio } from '../helpers/data-generator.js';

export function catalogoAberto() {
  listarProdutos({ page: aleatorio(1, 250), limit: 20 });
}
