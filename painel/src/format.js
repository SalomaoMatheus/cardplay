// Formatação e pequenos cálculos compartilhados pelos gráficos

const inteiro = new Intl.NumberFormat('pt-BR');
const compacto = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 });
const decimal = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export const fmt = (n) => inteiro.format(Number(n ?? 0));
export const fmtCompacto = (n) => (Math.abs(n) < 10000 ? fmt(n) : compacto.format(n));
export const fmtDecimal = (n) => decimal.format(Number.isFinite(n) ? n : 0);
export const fmtPct = (n, casas = 0) => `${(Number.isFinite(n) ? n * 100 : 0).toLocaleString('pt-BR', { maximumFractionDigits: casas, minimumFractionDigits: casas })}%`;

export const SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
export const SEMANA_LONGA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

// "2026-12-05" -> "05/12"; com semana: "sáb, 05/12"
export function rotuloDia (dia, comSemana = false) {
  const curto = `${dia.slice(8, 10)}/${dia.slice(5, 7)}`;
  return comSemana ? `${SEMANA[new Date(`${dia}T12:00:00Z`).getUTCDay()].toLowerCase()}, ${curto}` : curto;
}

export function somarDias (dia, n) {
  const d = new Date(`${dia}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function diasEntre (de, ate) {
  return Math.round((Date.parse(`${ate}T12:00:00Z`) - Date.parse(`${de}T12:00:00Z`)) / 86400000);
}

// Variação relativa; null quando não há base de comparação
export function variacao (atual, anterior) {
  if (anterior == null || !anterior) return null;
  return (atual - anterior) / anterior;
}

// Teto "redondo" do eixo e os ticks (0, 25, 50…)
export function eixo (max, alvo = 4) {
  if (max <= 0) return { teto: 1, ticks: [0, 1] };
  const bruto = max / alvo;
  const mag = 10 ** Math.floor(Math.log10(bruto));
  const passo = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((p) => p >= bruto);
  const teto = Math.ceil(max / passo) * passo;
  const ticks = [];
  for (let v = 0; v <= teto + passo / 2; v += passo) ticks.push(Math.round(v * 100) / 100);
  return { teto, ticks };
}

// Rampa sequencial (um matiz, escuro -> claro no tema escuro): mais é mais claro
export const RAMPA = ['#2a2245', '#3b2f66', '#4f3f8c', '#6553b3', '#7d6bd6', '#9a8bea', '#bcb1f4', '#e2dcfc'];
export const corDaRampa = (t) => RAMPA[Math.min(RAMPA.length - 1, Math.max(0, Math.floor(t * RAMPA.length)))];
