// Recebe lotes de eventos de uso do tarot v2 e grava no D1.
// Corpo (text/plain ou JSON, para funcionar com sendBeacon sem preflight):
//   { "s": "<id da sessão>", "e": [ { "t": "acesso" | "tiragem" | "carta" | "clique", ... } ] }
// Só os campos conhecidos de cada tipo são gravados; o resto é descartado.

const MAX_BODY = 16 * 1024;
const MAX_EVENTS = 50;
const ROWS_PER_INSERT = 10; // D1 aceita até 100 parâmetros por consulta (8 colunas × 10 linhas)

const SPREADS = ['free', 'oneCard', 'threeRandom', 'threeCards', 'majorMinor', 'hermeticLaws'];
const SCREENS = ['xs', 'sm', 'md', 'lg', 'xl'];
const SESSION = /^[A-Za-z0-9-]{8,36}$/;

function oneOf (list, value) {
  return list.includes(value) ? value : null;
}

function unit (value) {
  return typeof value === 'number' && value >= 0 && value <= 1 ? Math.round(value * 100) / 100 : null;
}

// Usa a hora do navegador se for plausível (últimas 24 h); senão, a hora de chegada
function eventTime (ts, now) {
  return Number.isInteger(ts) && ts > now - 86400000 && ts <= now + 300000 ? ts : now;
}

// Devolve a linha a gravar ou null se o evento for inválido
function toRow (event, session, now) {
  if (typeof event !== 'object' || event === null) return null;
  const at = Math.floor(eventTime(event.ts, now) / 1000);
  const base = { at, session, type: event.t, spread: null, card: null, x: null, y: null, screen: null };

  switch (event.t) {
    case 'acesso':
      base.screen = oneOf(SCREENS, event.screen);
      return base.screen ? base : null;
    case 'tiragem':
      base.spread = oneOf(SPREADS, event.spread);
      return base.spread ? base : null;
    case 'carta':
      if (!Number.isInteger(event.card) || event.card < 0 || event.card > 999) return null;
      base.card = event.card;
      base.spread = oneOf(SPREADS, event.spread);
      return base;
    case 'clique':
      base.x = unit(event.x);
      base.y = unit(event.y);
      base.screen = oneOf(SCREENS, event.screen);
      return base.x !== null && base.y !== null && base.screen ? base : null;
    default:
      return null;
  }
}

function reply (status, origin, body) {
  const headers = { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' };
  if (body) headers['Content-Type'] = 'text/plain';
  return new Response(body ?? null, { status, headers });
}

export default {
  async fetch (request, env) {
    const origin = env.ALLOWED_ORIGIN;
    if (request.headers.get('Origin') !== origin) return reply(403, origin, 'origem não permitida');

    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          'Access-Control-Allow-Origin': origin,
          'Access-Control-Allow-Methods': 'POST',
          'Access-Control-Allow-Headers': 'Content-Type',
          'Access-Control-Max-Age': '86400',
          Vary: 'Origin',
        },
      });
    }
    if (request.method !== 'POST') return reply(405, origin, 'use POST');

    if (Number(request.headers.get('Content-Length') ?? 0) > MAX_BODY) return reply(413, origin, 'lote grande demais');
    const text = await request.text();
    if (text.length > MAX_BODY) return reply(413, origin, 'lote grande demais');

    let batch;
    try {
      batch = JSON.parse(text);
    } catch {
      return reply(400, origin, 'JSON inválido');
    }
    if (typeof batch?.s !== 'string' || !SESSION.test(batch.s)) return reply(400, origin, 'sessão inválida');
    if (!Array.isArray(batch.e) || batch.e.length === 0) return reply(400, origin, 'lote vazio');
    if (batch.e.length > MAX_EVENTS) return reply(413, origin, 'eventos demais no lote');

    const now = Date.now();
    const rows = batch.e.map((event) => toRow(event, batch.s, now));
    if (rows.includes(null)) return reply(400, origin, 'evento inválido');

    const statements = [];
    for (let i = 0; i < rows.length; i += ROWS_PER_INSERT) {
      const chunk = rows.slice(i, i + ROWS_PER_INSERT);
      const values = chunk.map(() => '(?, ?, ?, ?, ?, ?, ?, ?)').join(', ');
      const params = chunk.flatMap((r) => [r.at, r.session, r.type, r.spread, r.card, r.x, r.y, r.screen]);
      statements.push(env.DB.prepare(
        `INSERT INTO events (at, session, type, spread, card, x, y, screen) VALUES ${values}`,
      ).bind(...params));
    }
    await env.DB.batch(statements);

    return reply(204, origin);
  },
};
