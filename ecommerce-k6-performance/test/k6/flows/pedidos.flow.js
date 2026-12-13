// ============================================================================
// MODELO ABERTO - 3 requests por iteração: carrinho + criar pedido + listar
// Usa os tokens gerados UMA vez na função setup() (um token por usuário da
// massa de dados), evitando fazer login a cada iteração.
// ============================================================================
import exec from 'k6/execution';
import { aleatorio } from '../helpers/data-generator.js';
import { adicionarItem } from '../services/cart.service.js';
import { criarPedido, listarPedidos } from '../services/order.service.js';

export function pedidosAberto(data) {
  // Cada iteração usa um usuário diferente (circular) -> carrinhos independentes
  const token = data.tokens[exec.scenario.iterationInTest % data.tokens.length];

  adicionarItem(token, aleatorio(1, 5000), 1);
  criarPedido(token);
  listarPedidos(token);
}
