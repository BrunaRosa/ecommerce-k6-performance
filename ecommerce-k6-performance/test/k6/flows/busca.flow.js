// MODELO ABERTO - 1 request (GET /search/products) por iteração
import exec from 'k6/execution';
import { buscarProdutos } from '../services/product.service.js';
import { TERMOS_BUSCA } from '../shared-data.js';

export function buscaAberto() {
  // Data driven: percorre a massa de dados de forma sequencial/circular
  const termo = TERMOS_BUSCA[exec.scenario.iterationInTest % TERMOS_BUSCA.length];
  buscarProdutos(termo);
}
