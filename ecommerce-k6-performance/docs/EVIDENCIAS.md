# Evidências de desempenho — E-commerce Performance Lab

## Objetivo e critério

Esta execução identifica operações cuja latência média ultrapassa o SLO configurado. O limite é **média abaixo de 400 ms por request**; a taxa de erros da aplicação deve ficar **abaixo de 1%**. O teste separa as operações em cenários e atribui tags de endpoint às requests.

## Execução analisada

- Relatório: [dashboard HTML do k6](../test/k6/reports/dashboard.html)
- Data e hora exibidas no relatório: **2026-12-13 19:29:46**
- Execução completa com os quatro cenários: jornada baseline, catálogo, busca e pedidos.
- O resumo do relatório agrega os dados da execução completa. Não identifica, por si só, em qual instante ou cenário ocorreu cada erro global.

## Resultado

| Operação | Média exibida no dashboard | Limite | Resultado |
|---|---:|---:|---|
| `GET /products` (`duracao_produtos_listar`) | **959 ms** | 400 ms | **Falhou**, cerca de 2,4× o limite |
| `GET /search/products` (`duracao_busca_produtos`) | **~1 s** | 400 ms | **Falhou**, cerca de 2,5× o limite |
| `POST /orders` (`duracao_pedido_criar`) | 60 ms | 400 ms | Dentro do limite |
| `GET /orders` (`duracao_pedidos_listar`) | 60 ms | 400 ms | Dentro do limite |

Os valores de busca são apresentados arredondados no dashboard. O p95 das duas operações de catálogo e busca também aparece na faixa de **~2 s**, reforçando que a cauda de latência está elevada. O resumo geral registra ainda **8,3% de `erros_aplicacao`**, acima do limite de 1%, **13,2 mil requests**, média global de **31,47 req/s** e **336 iterações descartadas**.

> A taxa de erros de 8,3% é global para a execução. O relatório agregado não permite atribuí-la a um endpoint específico; por isso, a evidência de falha individual abaixo é baseada nas médias das métricas customizadas por operação.

## Evidência: `GET /products`

O cenário `catalogo_aberto` chama o serviço `listarProdutos` uma vez por iteração. A consulta sorteia uma página entre 1 e 250 e solicita 20 itens.

Trecho de [product.service.js](../test/k6/services/product.service.js):

```js
const res = http.get(`${BASE_URL}/products?${querystring(params)}`, {
	tags: { endpoint: 'produtos_listar' },
});
registrarResposta('produtos_listar', res);
```

Request equivalente:

```bash
curl 'http://localhost:3000/products?page=1&limit=20'
```

O dashboard mede `duracao_produtos_listar` em **959 ms de média**, aproximadamente **2,4 vezes** o SLO de 400 ms. O threshold por cenário está definido em [thresholds.js](../test/k6/config/thresholds.js) como `avg<400`.

## Evidência: `GET /search/products`

O cenário `busca_aberto` seleciona um termo da massa de dados e chama `buscarProdutos`. A busca adiciona o termo, filtros opcionais e `limit=20` à query string.

Trecho de [product.service.js](../test/k6/services/product.service.js):

```js
const res = http.get(
	`${BASE_URL}/search/products?${querystring({
		q: termo.q,
		minPrice: termo.minPrice,
		maxPrice: termo.maxPrice,
		limit: 20,
	})}`,
	{ tags: { endpoint: 'busca_produtos' } }
);
registrarResposta('busca_produtos', res);
```

Request equivalente usando um termo da massa de dados:

```bash
curl 'http://localhost:3000/search/products?q=notebook&limit=20'
```

O dashboard mostra `duracao_busca_produtos` com média de aproximadamente **1 s**, cerca de **2,5 vezes** o limite de 400 ms. Seu threshold por cenário também é `avg<400` em [thresholds.js](../test/k6/config/thresholds.js).

## Como reproduzir

Na raiz deste projeto, com a API disponível em `http://localhost:3000`, execute:

```bash
npm run k6:full
```

O comando gera o relatório em `test/k6/reports/dashboard.html`. Os thresholds por endpoint e cenário definem as médias abaixo de 400 ms e taxa de erros abaixo de 1%; o k6 sinaliza falha quando algum limite não é atendido.

## Conclusão

Há evidência de violação do SLO de latência em **duas operações**: `GET /products` e `GET /search/products`. As médias registradas superam o limite de 400 ms, enquanto `POST /orders` e `GET /orders` permanecem abaixo dele. Além disso, a execução completa registra uma taxa global de erros de 8,3% e iterações descartadas, sinais adicionais de degradação sob carga. A atribuição dos erros a endpoints requer consultar as séries etiquetadas no resumo detalhado do k6, pois o dashboard HTML agregado não faz essa atribuição.
