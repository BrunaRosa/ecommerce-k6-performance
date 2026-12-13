// ============================================================================
// Cenários de carga
//  - MODELO FECHADO (closed model): executor ramping-vus -> controla nº de VUs
//  - MODELO ABERTO  (open model):   executor ramping-arrival-rate -> controla
//    o throughput (iterações por segundo), independente do tempo de resposta
//
// Os cenários rodam UM APÓS O OUTRO (startTime calculado automaticamente) para
// que a carga de um não contamine as métricas do outro. A API degrada em
// função do total de req/s que recebe, então isolar os cenários é essencial
// para atribuir a lentidão/erro ao endpoint correto.
// ============================================================================
import { PROFILE, SELECTED_SCENARIOS, RATE_FACTOR, VUS } from './env.js';

const SMOKE = PROFILE === 'smoke';
const GRACEFUL_S = 10; // tempo para iterações em andamento terminarem
const GAP_S = 15; // respiro entre cenários (a API mede req/s numa janela de 1s)

const toSeconds = (d) => parseInt(d, 10); // todas as durações usam o formato "Ns"
const totalSeconds = (stages) => stages.reduce((acc, s) => acc + toSeconds(s.duration), 0);

// ---- Stages do modelo FECHADO (ramp-up -> patamar -> ramp-down) -------------
function stagesFechado() {
  const alvo = SMOKE ? Math.min(VUS, 2) : VUS;
  return SMOKE
    ? [
        { duration: '5s', target: alvo }, // ramp-up
        { duration: '10s', target: alvo }, // patamar
        { duration: '5s', target: 0 }, // ramp-down
      ]
    : [
        { duration: '20s', target: alvo }, // ramp-up
        { duration: '40s', target: alvo }, // patamar
        { duration: '10s', target: 0 }, // ramp-down
      ];
}

// ---- Stages do modelo ABERTO: degraus de throughput -------------------------
// cada nível = sobe (ramp-up) e mantém; no fim desce para 0 (ramp-down)
function stagesAberto(niveis) {
  const usados = SMOKE ? niveis.slice(0, 2) : niveis;
  const rampa = SMOKE ? 2 : 5;
  const patamar = SMOKE ? 4 : 15;
  const descida = SMOKE ? 2 : 5;

  const stages = [];
  usados.forEach((nivel) => {
    const alvo = Math.max(1, Math.round(nivel * RATE_FACTOR));
    stages.push({ duration: `${rampa}s`, target: alvo });
    stages.push({ duration: `${patamar}s`, target: alvo });
  });
  stages.push({ duration: `${descida}s`, target: 0 });
  return stages;
}

const DEFINICOES = [
  {
    // MODELO FECHADO: jornada completa de compra, baixa carga (baseline do SLO)
    name: 'jornada_compra',
    stages: stagesFechado(),
    config: {
      executor: 'ramping-vus',
      startVUs: 0,
      gracefulRampDown: '5s',
      gracefulStop: `${GRACEFUL_S}s`,
      exec: 'jornadaCompra',
      tags: { modelo: 'fechado' },
    },
  },
  {
    // MODELO ABERTO: GET /products (níveis em req/s: 1 req por iteração)
    name: 'catalogo_aberto',
    stages: stagesAberto([20, 50, 80, 110]),
    config: {
      executor: 'ramping-arrival-rate',
      startRate: 1,
      timeUnit: '1s',
      preAllocatedVUs: SMOKE ? 20 : 60,
      maxVUs: SMOKE ? 100 : 500,
      gracefulStop: `${GRACEFUL_S}s`,
      exec: 'catalogoAberto',
      tags: { modelo: 'aberto' },
    },
  },
  {
    // MODELO ABERTO: GET /search/products (1 req por iteração)
    name: 'busca_aberto',
    stages: stagesAberto([30, 55, 70, 90]),
    config: {
      executor: 'ramping-arrival-rate',
      startRate: 1,
      timeUnit: '1s',
      preAllocatedVUs: SMOKE ? 20 : 60,
      maxVUs: SMOKE ? 100 : 400,
      gracefulStop: `${GRACEFUL_S}s`,
      exec: 'buscaAberto',
      tags: { modelo: 'aberto' },
    },
  },
  {
    // MODELO ABERTO: carrinho + POST /orders + GET /orders
    // (3 requests por iteração: 2 it/s ~ 6 req/s | 22 it/s ~ 66 req/s)
    name: 'pedidos_aberto',
    stages: stagesAberto([2, 5, 10, 15, 22]),
    config: {
      executor: 'ramping-arrival-rate',
      startRate: 1,
      timeUnit: '1s',
      preAllocatedVUs: SMOKE ? 10 : 30,
      maxVUs: SMOKE ? 50 : 200,
      gracefulStop: `${GRACEFUL_S}s`,
      exec: 'pedidosAberto',
      tags: { modelo: 'aberto' },
    },
  },
];

export const NOMES_CENARIOS = DEFINICOES.map((d) => d.name);

export function isSelected(nome) {
  return SELECTED_SCENARIOS.length === 0 || SELECTED_SCENARIOS.indexOf(nome) !== -1;
}

export function buildScenarios() {
  SELECTED_SCENARIOS.forEach((nome) => {
    if (NOMES_CENARIOS.indexOf(nome) === -1) {
      throw new Error(`Cenário inválido: "${nome}". Opções: ${NOMES_CENARIOS.join(', ')}`);
    }
  });

  const scenarios = {};
  let cursor = 0;
  DEFINICOES.filter((d) => isSelected(d.name)).forEach((def) => {
    scenarios[def.name] = Object.assign({}, def.config, {
      stages: def.stages,
      startTime: `${cursor}s`,
    });
    cursor += totalSeconds(def.stages) + GRACEFUL_S + GAP_S;
  });
  return scenarios;
}
