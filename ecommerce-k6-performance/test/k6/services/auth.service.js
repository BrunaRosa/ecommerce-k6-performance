import http from 'k6/http';
import { check } from 'k6';
import { BASE_URL } from '../config/env.js';
import { JSON_HEADERS, corpoJson } from '../helpers/http.js';
import { registrarResposta, usuariosCadastrados } from '../helpers/metrics.js';

export function registrarUsuario(usuario) {
  const res = http.post(`${BASE_URL}/auth/register`, JSON.stringify(usuario), {
    headers: JSON_HEADERS,
    tags: { endpoint: 'auth_registrar' },
  });

  const ok = check(res, {
    'auth/register: status 201': (r) => r.status === 201,
    'auth/register: retornou o id do usuário': (r) => {
      const b = corpoJson(r);
      return !!(b && b.user && b.user.id);
    },
  });
  if (ok) usuariosCadastrados.add(1);
  registrarResposta('auth_registrar', res);
  return res;
}

// Retorna o token JWT (ou null). O token é REAPROVEITADO nas próximas requests.
export function login(email, password, endpoint = 'auth_login') {
  const res = http.post(`${BASE_URL}/auth/login`, JSON.stringify({ email, password }), {
    headers: JSON_HEADERS,
    tags: { endpoint },
  });

  check(res, {
    'auth/login: status 200': (r) => r.status === 200,
    'auth/login: retornou token': (r) => {
      const b = corpoJson(r);
      return !!(b && b.token);
    },
  });
  registrarResposta(endpoint, res);

  const body = corpoJson(res);
  return body && body.token ? body.token : null;
}
