// ============================================================================
// MODELO FECHADO - jornada completa de um cliente novo:
// cadastro -> login -> lista produtos -> detalhe -> busca -> carrinho -> pedido
// ============================================================================
import { gerarUsuario, aleatorio } from '../helpers/data-generator.js';
import { corpoJson } from '../helpers/http.js';
import { thinkTime } from '../helpers/think-time.js';
import { TERMOS_BUSCA } from '../shared-data.js';
import { registrarUsuario, login } from '../services/auth.service.js';
import { listarProdutos, detalharProduto, buscarProdutos } from '../services/product.service.js';
import { adicionarItem } from '../services/cart.service.js';
import { criarPedido, obterPedido, listarPedidos } from '../services/order.service.js';

export function jornadaCompra() {
  // 1) Dados dinâmicos: usuário com e-mail único a cada iteração
  const usuario = gerarUsuario();
  registrarUsuario(usuario);
  thinkTime();

  // 2) Login e captura do token (reaproveitado nas requests seguintes)
  const token = login(usuario.email, usuario.password);
  if (!token) return; // sem token não há como seguir a jornada
  thinkTime();

  // 3) Lista produtos e reaproveita um id retornado nesta resposta
  const lista = corpoJson(listarProdutos({ page: aleatorio(1, 20), limit: 10 }));
  const produtos = lista && lista.items ? lista.items : [];
  if (produtos.length === 0) return;
  const produto = produtos[aleatorio(0, produtos.length - 1)];
  thinkTime();

  // 4) Detalhe do produto escolhido
  detalharProduto(produto.id);
  thinkTime();

  // 5) Busca com termo vindo da massa de dados externa (SharedArray)
  buscarProdutos(TERMOS_BUSCA[aleatorio(0, TERMOS_BUSCA.length - 1)]);
  thinkTime();

  // 6) Carrinho -> Pedido
  adicionarItem(token, produto.id, 1);
  thinkTime();

  const resPedido = criarPedido(token);
  const pedido = corpoJson(resPedido);
  if (resPedido.status === 201 && pedido) {
    thinkTime();
    obterPedido(token, pedido.id); // reaproveita o id do pedido recém-criado
  }
  thinkTime();

  // 7) Histórico de pedidos
  listarPedidos(token);
}
