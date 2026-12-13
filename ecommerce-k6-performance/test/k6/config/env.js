// ============================================================================
// Variáveis de ambiente (k6 -e NOME=valor  ou  $env:NOME / export NOME)
// Todas têm valor padrão, então o teste roda sem nenhum parâmetro.
// ============================================================================
const num = (valor, padrao) => {
  const n = Number(valor);
  return valor !== undefined && valor !== '' && !Number.isNaN(n) ? n : padrao;
};

export const BASE_URL = (__ENV.BASE_URL || 'http://localhost:3000').replace(/\/+$/, '');

export const PROFILE = (__ENV.PROFILE || 'full').toLowerCase();

export const SELECTED_SCENARIOS = (__ENV.SCENARIOS || '')
  .split(',')
  .map((s) => s.trim())
  .filter((s) => s.length > 0);

export const VUS = num(__ENV.VUS, 5);

export const RATE_FACTOR = num(__ENV.RATE_FACTOR, 1);

export const THINK_TIME_MIN = num(__ENV.THINK_TIME_MIN, 1);
export const THINK_TIME_MAX = num(__ENV.THINK_TIME_MAX, 3);

export const SLO_AVG_MS = num(__ENV.SLO_AVG_MS, 400);
export const SLO_ERROR_RATE = num(__ENV.SLO_ERROR_RATE, 0.01);
