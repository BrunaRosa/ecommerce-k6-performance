// ============================================================================
// GERAÇÃO DINÂMICA DE DADOS
// O e-mail é único por usuário/iteração/execução, então o cadastro nunca
// retorna 409 (e-mail já cadastrado), mesmo com vários VUs e várias execuções.
// Combina: timestamp + id do VU + nº da iteração + sufixo aleatório.
// ============================================================================
import exec from 'k6/execution';

export function aleatorio(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function sufixoUnico() {
  const ts = Date.now().toString(36);
  const rnd = Math.floor(Math.random() * 1e9).toString(36);
  return `${ts}-${exec.vu.idInTest}-${exec.vu.iterationInScenario}-${rnd}`;
}

export function gerarUsuario() {
  const id = sufixoUnico();
  return {
    name: `Usuario Perf ${id}`,
    email: `perf_${id}@loadtest.local`,
    password: 'Senha@123456',
  };
}
