import { Variacao } from './ui.jsx';
import { fmtCompacto, fmt, variacao } from '../format.js';

export const METRICAS = [
  { chave: 'acessos', rotulo: 'Acessos', ajuda: 'Páginas abertas' },
  { chave: 'sessoes', rotulo: 'Sessões', ajuda: 'Abas distintas' },
  { chave: 'tiragens', rotulo: 'Tiragens', ajuda: 'Leituras iniciadas' },
  { chave: 'cartas', rotulo: 'Cartas reveladas', ajuda: 'Cartas viradas' },
  { chave: 'cliques', rotulo: 'Cliques', ajuda: 'Toques na mesa' },
];

function Sparkline ({ valores }) {
  if (valores.length < 2) return null;
  const L = 112, A = 32;
  const max = Math.max(1, ...valores);
  const pts = valores.map((v, i) => [(i / (valores.length - 1)) * (L - 6) + 3, A - 4 - (v / max) * (A - 8)]);
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('');
  const [ux, uy] = pts[pts.length - 1];
  return (
    <svg className="sparkline" width={L} height={A} viewBox={`0 0 ${L} ${A}`} aria-hidden="true">
      <path d={`${d}L${ux},${A}L3,${A}Z`} className="spark-area" />
      <path d={d} className="spark-linha" />
      <circle cx={ux} cy={uy} r="3.5" className="spark-ponto" />
    </svg>
  );
}

export default function Kpis ({ totais, serie, selecionada, aoSelecionar }) {
  return (
    <div className="kpis">
      {METRICAS.map((m) => {
        const atual = totais.atual[m.chave];
        return (
          <button key={m.chave} type="button" className="kpi" aria-pressed={selecionada === m.chave}
            onClick={() => aoSelecionar(m.chave)} title={`${m.rotulo}: ${fmt(atual)} — ver por dia`}>
            <span className="kpi-rotulo">{m.rotulo}</span>
            <span className="kpi-linha">
              <span className="kpi-valor">{fmtCompacto(atual)}</span>
              <Sparkline valores={serie.map((d) => d[m.chave])} />
            </span>
            {totais.anterior
              ? <Variacao valor={variacao(atual, totais.anterior[m.chave])} />
              : <span className="variacao">{m.ajuda}</span>}
          </button>
        );
      })}
    </div>
  );
}
