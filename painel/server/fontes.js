// De onde vêm os dados: o D1 de produção (pela API da Cloudflare, com o token do .env)
// ou, sem token ou com PAINEL_DEMO=1, um SQLite em memória com eventos inventados.

import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

export function fonteD1 ({ token, account, wranglerToml }) {
  const databaseId = readFileSync(wranglerToml, 'utf8').match(/database_id\s*=\s*"([^"]+)"/)[1];
  return async function query (sql) {
    const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/d1/database/${databaseId}/query`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ sql }),
    });
    const json = await res.json().catch(() => ({}));
    if (!json.success) throw new Error(`D1 respondeu ${res.status}: ${JSON.stringify(json.errors ?? [])}`);
    return json.result[0].results;
  };
}

export function fonteDemo ({ migration }) {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(migration, 'utf8'));
  povoar(db);
  return async (sql) => db.prepare(sql).all().map((row) => ({ ...row }));
}

// Gerador determinístico (mesma semente = mesmos dados a cada execução)
function mulberry32 (seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function povoar (db) {
  const rnd = mulberry32(47);
  const sorteio = (pesos) => {
    const total = Object.values(pesos).reduce((a, b) => a + b, 0);
    let r = rnd() * total;
    for (const [k, p] of Object.entries(pesos)) if ((r -= p) < 0) return k;
    return Object.keys(pesos)[0];
  };
  const perto = (c, spread) => Math.min(1, Math.max(0, c + (rnd() + rnd() + rnd() - 1.5) * spread));

  const TELAS = { xs: 46, sm: 9, md: 7, lg: 26, xl: 12 };
  const TIRAGENS = { threeCards: 34, oneCard: 27, threeRandom: 18, majorMinor: 12, free: 9 };
  const CARTAS_POR = { threeCards: 3, oneCard: 1, threeRandom: 3, majorMinor: 2 };
  // Pesos por hora do dia (Brasília): pico à noite, vale de madrugada
  const HORAS = [3, 2, 1, 1, 1, 1, 2, 4, 6, 7, 8, 9, 10, 9, 9, 10, 11, 13, 16, 20, 23, 22, 16, 8];
  // Onde as pessoas clicam (relativo ao canvas): baralho, cartas da mesa, botões de baixo
  const ALVOS = [[0.5, 0.42, 0.10, 5], [0.3, 0.45, 0.06, 3], [0.7, 0.45, 0.06, 3], [0.5, 0.88, 0.05, 4], [0.18, 0.9, 0.04, 2], [0.82, 0.9, 0.04, 2], [0.5, 0.1, 0.05, 1]];

  const insert = db.prepare('INSERT INTO events (at, session, type, spread, card, x, y, screen) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
  const agora = Math.floor(Date.now() / 1000);
  const DIAS = 150;
  db.exec('BEGIN');
  for (let d = DIAS - 1; d >= 0; d--) {
    const meiaNoite = Math.floor((agora - 3 * 3600) / 86400) * 86400 + 3 * 3600 - d * 86400;
    const semana = new Date((meiaNoite - 3 * 3600) * 1000).getUTCDay();
    const crescimento = 10 + 48 * ((DIAS - d) / DIAS) ** 1.6;
    const fimDeSemana = semana === 0 || semana === 6 ? 1.3 : 1;
    const sessoes = Math.round(crescimento * fimDeSemana * (0.75 + rnd() * 0.5));
    for (let s = 0; s < sessoes; s++) {
      const hora = Number(sorteio(Object.fromEntries(HORAS.map((p, h) => [h, p]))));
      let at = meiaNoite + hora * 3600 + Math.floor(rnd() * 3600);
      if (at > agora) continue;
      const id = `demo-${d}-${s}-${Math.floor(rnd() * 1e6)}`;
      const tela = sorteio(TELAS);
      insert.run(at, id, 'acesso', null, null, null, null, tela);
      const nTiragens = sorteio({ 0: 22, 1: 41, 2: 22, 3: 10, 4: 5 });
      for (let t = 0; t < nTiragens; t++) {
        at += 20 + Math.floor(rnd() * 90);
        const spread = sorteio(TIRAGENS);
        insert.run(at, id, 'tiragem', spread, null, null, null, null);
        const nCartas = CARTAS_POR[spread] ?? 1 + Math.floor(rnd() * 5);
        for (let c = 0; c < nCartas; c++) {
          // Arcanos maiores (0–21) aparecem um pouco mais; algumas cartas são "queridinhas"
          const card = rnd() < 0.12 ? Math.floor(rnd() ** 1.2 * 22) : Math.floor(rnd() * 78);
          insert.run(at + c * 4, id, 'carta', spread, card, null, null, null);
        }
      }
      const nCliques = 3 + Math.floor(rnd() * (6 + nTiragens * 8));
      for (let k = 0; k < nCliques; k++) {
        const [cx, cy, r] = ALVOS[Number(sorteio(Object.fromEntries(ALVOS.map((a, i) => [i, a[3]]))))];
        const x = Math.round(perto(cx, r) * 100) / 100;
        const y = Math.round(perto(cy, r) * 100) / 100;
        insert.run(at + k * 3, id, 'clique', null, null, x, y, tela);
      }
    }
  }
  db.exec('COMMIT');
}
