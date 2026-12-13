export const JSON_HEADERS = { 'Content-Type': 'application/json' };

// Headers autenticados: reaproveita o token obtido em outra request (login)
export function authHeaders(token) {
  return { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };
}

// res.json() lança exceção se o corpo não for JSON (ex.: erro 503 sem corpo)
export function corpoJson(res) {
  try {
    return res.json();
  } catch (e) {
    return null;
  }
}
