// ============================================================================
// MASSA DE DADOS EXTERNA (Data Driven Test) com SharedArray
// SharedArray carrega o arquivo UMA vez e compartilha a memória entre todos os
// VUs (sem duplicar o JSON em cada VU).
// Este arquivo fica na mesma pasta do main.test.js de propósito: assim o
// caminho de open() é o mesmo seja ele resolvido a partir do script principal
// ou do módulo que o chama.
// ============================================================================
import { SharedArray } from 'k6/data';

// 50 usuários pré-cadastrados na API (cliente1..cliente50@ecommerce.local)
export const USUARIOS = new SharedArray('usuarios', () => JSON.parse(open('./data/users.json')));

// Termos de busca com filtros opcionais de preço
export const TERMOS_BUSCA = new SharedArray('termos de busca', () =>
  JSON.parse(open('./data/search-terms.json'))
);
