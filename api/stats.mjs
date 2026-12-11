// Gera api/stats.html com os números de uso e o mapa de calor, lendo o D1 pela API da Cloudflare.
// Uso: npm run stats (lê CLOUDFLARE_API_TOKEN e CLOUDFLARE_ACCOUNT_ID do .env da raiz do projeto).
// A leitura fica só aqui, com o seu token: o Worker não expõe nenhuma consulta.

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const here = (path) => fileURLToPath(new URL(path, import.meta.url));
const { CLOUDFLARE_API_TOKEN: token, CLOUDFLARE_ACCOUNT_ID: account } = process.env;
if (!token || !account) {
  console.error('Faltam CLOUDFLARE_API_TOKEN e CLOUDFLARE_ACCOUNT_ID (no .env da raiz do projeto).');
  process.exit(1);
}
const databaseId = readFileSync(here('./wrangler.toml'), 'utf8').match(/database_id\s*=\s*"([^"]+)"/)[1];
const cardNames = new Map(JSON.parse(readFileSync(here('../v2/src/cards.json'), 'utf8')).map((c) => [c.id, c.name_pt]));

const SPREAD_NAMES = {
  free: 'Tiragem livre',
  oneCard: '1 Carta Aleatória',
  threeRandom: '3 Cartas Aleatórias',
  threeCards: 'Passado · Presente · Futuro',
  majorMinor: 'Arcano Maior e Menor',
  hermeticLaws: '7 Leis Herméticas',
};
const REAL = "session NOT LIKE 'teste-e2e-%'"; // ignora os lotes dos testes
const DAY = "date(at, 'unixepoch', '-3 hours')"; // dia no horário de Brasília

async function query (sql) {
  const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/d1/database/${databaseId}/query`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ sql }),
  });
  const json = await res.json();
  if (!json.success) throw new Error(`D1: ${JSON.stringify(json.errors)}`);
  return json.result[0].results;
}

const [totals, spreads, cards, clicksByDay, heat] = await Promise.all([
  query(`SELECT
      SUM(type = 'acesso') AS acessos,
      COUNT(DISTINCT CASE WHEN type = 'acesso' THEN session END) AS sessoes,
      SUM(type = 'tiragem') AS tiragens,
      SUM(type = 'carta') AS cartas,
      SUM(type = 'clique') AS cliques,
      MIN(${DAY}) AS desde
    FROM events WHERE ${REAL}`),
  query(`SELECT spread, COUNT(*) AS n FROM events WHERE type = 'tiragem' AND ${REAL} GROUP BY spread ORDER BY n DESC`),
  query(`SELECT card, COUNT(*) AS n FROM events WHERE type = 'carta' AND ${REAL} GROUP BY card ORDER BY n DESC LIMIT 15`),
  query(`SELECT ${DAY} AS dia, COUNT(*) AS n FROM events WHERE type = 'clique' AND ${REAL}
    AND at >= unixepoch('now', '-30 days') GROUP BY dia ORDER BY dia`),
  query(`SELECT screen, x, y, COUNT(*) AS n FROM events WHERE type = 'clique' AND ${REAL} GROUP BY screen, x, y`),
]);

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const fmt = (n) => Number(n ?? 0).toLocaleString('pt-BR');

function bars (rows, label) {
  if (rows.length === 0) return '<p class="empty">Sem dados ainda.</p>';
  const max = Math.max(...rows.map((r) => r.n));
  return `<div class="bars">${rows.map((r) => `
    <div class="bar-row" title="${esc(label(r))}: ${fmt(r.n)}">
      <span class="bar-label">${esc(label(r))}</span>
      <span class="bar-track"><span class="bar" style="width:${(r.n / max) * 100}%"></span></span>
      <span class="bar-value">${fmt(r.n)}</span>
    </div>`).join('')}</div>`;
}

// Últimos 30 dias, com zero nos dias sem clique
function days () {
  const counts = new Map(clicksByDay.map((r) => [r.dia, r.n]));
  const list = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date(Date.now() - 3 * 3600000 - i * 86400000).toISOString().slice(0, 10);
    list.push({ dia: d, n: counts.get(d) ?? 0 });
  }
  return list;
}

function columns (rows) {
  const max = Math.max(1, ...rows.map((r) => r.n));
  const label = (d) => d.slice(8, 10) + '/' + d.slice(5, 7);
  return `<div class="cols">${rows.map((r, i) => `
    <div class="col" title="${label(r.dia)}: ${fmt(r.n)} cliques">
      <span class="col-bar" style="height:${(r.n / max) * 100}%"></span>
      <span class="col-label">${i % 5 === 0 || i === rows.length - 1 ? label(r.dia) : ''}</span>
    </div>`).join('')}</div>`;
}

const t = totals[0] ?? {};
const tiles = [
  ['Acessos', t.acessos], ['Sessões', t.sessoes], ['Tiragens', t.tiragens], ['Cartas reveladas', t.cartas], ['Cliques', t.cliques],
].map(([k, v]) => `<div class="tile"><div class="tile-value">${fmt(v)}</div><div class="tile-label">${k}</div></div>`).join('');

const html = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>Tarot Online · uso</title>
<style>
  :root { --surface: #fcfcfb; --ink: #1f1f1d; --muted: #6b6b66; --grid: #e6e5e1; --bar: #2a78d6; }
  * { box-sizing: border-box; }
  body { margin: 0; padding: 32px; background: var(--surface); color: var(--ink); font: 14px/1.4 system-ui, sans-serif; }
  h1 { font-size: 22px; margin: 0 0 4px; }
  h2 { font-size: 15px; margin: 0 0 12px; }
  .sub { color: var(--muted); margin: 0 0 24px; }
  .tiles { display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 32px; }
  .tile { border: 1px solid var(--grid); border-radius: 8px; padding: 12px 16px; min-width: 130px; }
  .tile-value { font-size: 26px; font-weight: 600; }
  .tile-label { color: var(--muted); }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(380px, 1fr)); gap: 32px; }
  section { min-width: 0; }
  .bars { display: grid; gap: 6px; }
  .bar-row { display: grid; grid-template-columns: 170px 1fr 48px; align-items: center; gap: 8px; }
  .bar-label { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .bar-track { height: 14px; }
  .bar { display: block; height: 100%; background: var(--bar); border-radius: 0 4px 4px 0; min-width: 2px; }
  .bar-row:hover .bar, .col:hover .col-bar { background: #1c5cab; }
  .bar-value { text-align: right; font-variant-numeric: tabular-nums; color: var(--muted); }
  .cols { display: flex; align-items: flex-end; gap: 2px; height: 160px; border-bottom: 1px solid var(--grid); padding-bottom: 18px; position: relative; }
  .col { flex: 1; height: 100%; display: flex; align-items: flex-end; position: relative; }
  .col-bar { display: block; width: 100%; background: var(--bar); border-radius: 4px 4px 0 0; }
  .col-label { position: absolute; bottom: -18px; left: 0; font-size: 11px; color: var(--muted); white-space: nowrap; }
  .empty { color: var(--muted); }
  .heat-controls { display: flex; gap: 6px; margin-bottom: 10px; flex-wrap: wrap; }
  .heat-controls button { border: 1px solid var(--grid); background: #fff; border-radius: 6px; padding: 4px 10px; cursor: pointer; font: inherit; }
  .heat-controls button[aria-pressed="true"] { border-color: var(--bar); color: var(--bar); font-weight: 600; }
  .heat-wrap { position: relative; display: inline-block; }
  #heat { border: 1px solid var(--grid); border-radius: 4px; background: #fff; display: block; }
  #tip { position: absolute; pointer-events: none; background: var(--ink); color: #fff; padding: 3px 8px; border-radius: 4px; font-size: 12px; display: none; white-space: nowrap; }
  .legend { display: flex; align-items: center; gap: 8px; color: var(--muted); font-size: 12px; margin-top: 8px; }
  .legend-ramp { width: 140px; height: 10px; border-radius: 2px; background: linear-gradient(to right, #cde2fb, #6da7ec, #2a78d6, #184f95, #0d366b); }
</style>
</head>
<body>
<h1>Tarot Online · uso</h1>
<p class="sub">Dados desde ${esc(t.desde ?? '—')} · gerado em ${new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })} (horário de Brasília)</p>
<div class="tiles">${tiles}</div>
<div class="grid">
  <section><h2>Tiragens por tipo</h2>${bars(spreads, (r) => SPREAD_NAMES[r.spread] ?? r.spread)}</section>
  <section><h2>Cartas mais tiradas (top 15)</h2>${bars(cards, (r) => cardNames.get(r.card) ?? `#${r.card}`)}</section>
  <section><h2>Cliques por dia (últimos 30 dias)</h2>${columns(days())}</section>
  <section>
    <h2>Mapa de calor dos cliques</h2>
    <div class="heat-controls" id="bands"></div>
    <div class="heat-wrap"><canvas id="heat"></canvas><div id="tip"></div></div>
    <div class="legend"><span>poucos</span><span class="legend-ramp"></span><span>muitos</span></div>
  </section>
</div>
<script>
const HEAT = ${JSON.stringify(heat)};
// Proporção aproximada da tela em cada faixa, só para o desenho não ficar distorcido
const BANDS = { todas: [4, 3], xs: [9, 19], sm: [3, 4], md: [4, 3], lg: [16, 10], xl: [16, 9] };
const RAMP = ['#cde2fb', '#9ec5f4', '#6da7ec', '#3987e5', '#2a78d6', '#1c5cab', '#184f95', '#0d366b'];
const canvas = document.getElementById('heat');
const tip = document.getElementById('tip');
const ctx = canvas.getContext('2d');
const CELL = 0.04; // agrupa em blocos de 4% da largura/altura
let cells = new Map();

function draw (band) {
  const [w, h] = BANDS[band];
  const scale = Math.min(420 / w, 420 / h);
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  cells = new Map();
  for (const p of HEAT) {
    if (band !== 'todas' && p.screen !== band) continue;
    const key = Math.min(Math.floor(p.x / CELL), 24) + ',' + Math.min(Math.floor(p.y / CELL), 24);
    cells.set(key, (cells.get(key) ?? 0) + p.n);
  }
  const max = Math.max(1, ...cells.values());
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const cw = canvas.width * CELL, ch = canvas.height * CELL;
  for (const [key, n] of cells) {
    const [cx, cy] = key.split(',').map(Number);
    ctx.fillStyle = RAMP[Math.min(RAMP.length - 1, Math.floor((Math.sqrt(n) / Math.sqrt(max)) * RAMP.length))];
    ctx.fillRect(cx * cw + 1, cy * ch + 1, cw - 2, ch - 2);
  }
  document.querySelectorAll('#bands button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.band === band));
}

for (const band of Object.keys(BANDS)) {
  const b = document.createElement('button');
  b.dataset.band = band;
  b.textContent = band === 'todas' ? 'Todas as telas' : band;
  b.onclick = () => draw(band);
  document.getElementById('bands').append(b);
}

canvas.addEventListener('mousemove', (e) => {
  const r = canvas.getBoundingClientRect();
  const key = Math.floor((e.clientX - r.left) / r.width / CELL) + ',' + Math.floor((e.clientY - r.top) / r.height / CELL);
  const n = cells.get(key) ?? 0;
  tip.textContent = n + (n === 1 ? ' clique' : ' cliques');
  tip.style.left = (e.clientX - r.left + 12) + 'px';
  tip.style.top = (e.clientY - r.top + 12) + 'px';
  tip.style.display = 'block';
});
canvas.addEventListener('mouseleave', () => { tip.style.display = 'none'; });
draw('todas');
</script>
</body>
</html>
`;

writeFileSync(here('./stats.html'), html);
console.log(`Gerado: ${here('./stats.html')}`);
