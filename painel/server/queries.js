// Consultas do painel. Rodam iguais no D1 (produção) e no SQLite em memória do modo demonstração.
// `query(sql)` recebe o SQL e devolve as linhas; `dias` vem de uma lista fechada (sem injeção).

export const PERIODOS = [7, 30, 90, 0]; // 0 = tudo

const REAL = "session NOT LIKE 'teste-e2e-%'"; // ignora os lotes dos testes
const DIA = "date(at, 'unixepoch', '-3 hours')"; // dia no horário de Brasília
// Meia-noite (Brasília) de n-1 dias atrás: o período cobre dias inteiros, incluindo hoje
const inicio = (n) => `unixepoch(date('now', '-3 hours', '-${n - 1} days'), '+3 hours')`;

export async function carregarEstatisticas (query, dias) {
  const atual = dias ? `at >= ${inicio(dias)}` : '1';
  const anterior = dias ? `at >= ${inicio(2 * dias)} AND at < ${inicio(dias)}` : '0';
  const noPeriodo = `${REAL} AND ${atual}`;

  const [totais, diario, tiragens, cartas, telas, horarios, cliques, meta] = await Promise.all([
    query(`SELECT periodo,
        SUM(type = 'acesso') AS acessos,
        COUNT(DISTINCT CASE WHEN type = 'acesso' THEN session END) AS sessoes,
        SUM(type = 'tiragem') AS tiragens,
        SUM(type = 'carta') AS cartas,
        SUM(type = 'clique') AS cliques,
        COUNT(DISTINCT CASE WHEN type = 'tiragem' THEN session END) AS sessoesComTiragem
      FROM (SELECT *, CASE WHEN ${atual} THEN 'atual' WHEN ${anterior} THEN 'anterior' END AS periodo
            FROM events WHERE ${REAL})
      WHERE periodo IS NOT NULL GROUP BY periodo`),
    query(`SELECT ${DIA} AS dia,
        SUM(type = 'acesso') AS acessos,
        COUNT(DISTINCT CASE WHEN type = 'acesso' THEN session END) AS sessoes,
        SUM(type = 'tiragem') AS tiragens,
        SUM(type = 'carta') AS cartas,
        SUM(type = 'clique') AS cliques
      FROM events WHERE ${REAL} AND (${atual} OR ${anterior}) GROUP BY dia ORDER BY dia`),
    query(`SELECT spread, COUNT(*) AS n FROM events WHERE type = 'tiragem' AND ${noPeriodo} GROUP BY spread ORDER BY n DESC`),
    query(`SELECT card, COUNT(*) AS n FROM events WHERE type = 'carta' AND ${noPeriodo} GROUP BY card`),
    query(`SELECT screen, COUNT(*) AS n FROM events WHERE type = 'acesso' AND ${noPeriodo} GROUP BY screen`),
    query(`SELECT CAST(strftime('%w', at, 'unixepoch', '-3 hours') AS INTEGER) AS semana,
        CAST(strftime('%H', at, 'unixepoch', '-3 hours') AS INTEGER) AS hora, COUNT(*) AS n
      FROM events WHERE type = 'acesso' AND ${noPeriodo} GROUP BY semana, hora`),
    query(`SELECT screen, x, y, COUNT(*) AS n FROM events WHERE type = 'clique' AND ${noPeriodo} GROUP BY screen, x, y`),
    query(`SELECT MIN(${DIA}) AS desde, MAX(at) AS ultimo, ${dias ? `date(${inicio(dias)}, 'unixepoch', '-3 hours')` : `MIN(${DIA})`} AS inicio,
        date('now', '-3 hours') AS hoje
      FROM events WHERE ${REAL}`),
  ]);

  const vazio = { acessos: 0, sessoes: 0, tiragens: 0, cartas: 0, cliques: 0, sessoesComTiragem: 0 };
  const porPeriodo = (p) => ({ ...vazio, ...totais.find((t) => t.periodo === p) });
  return {
    dias,
    meta: meta[0] ?? {},
    totais: { atual: porPeriodo('atual'), anterior: dias ? porPeriodo('anterior') : null },
    diario,
    tiragens,
    cartas,
    telas,
    horarios,
    cliques,
  };
}
