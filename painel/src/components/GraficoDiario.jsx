import { useState } from 'react';
import { Cartao, Dica, Segmentos } from './ui.jsx';
import Icone from './Icone.jsx';
import { METRICAS } from './Kpis.jsx';
import { useLargura } from '../hooks.js';
import { eixo, fmt, fmtCompacto, rotuloDia } from '../format.js';

const ALTURA = 260;
const M = { topo: 16, dir: 40, base: 28, esq: 44 };

function caminho (pontos) {
  return pontos.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join('');
}

export default function GraficoDiario ({ serie, anterior, metrica, aoMudarMetrica, hoje }) {
  const [ref, largura] = useLargura();
  const [foco, setFoco] = useState(null);
  const [tabela, setTabela] = useState(false);
  const info = METRICAS.find((m) => m.chave === metrica);

  const valores = serie.map((d) => d[metrica]);
  const valoresAnt = anterior?.map((d) => d[metrica]);
  const { teto, ticks } = eixo(Math.max(1, ...valores, ...(valoresAnt ?? [])));
  const w = Math.max(0, largura - M.esq - M.dir);
  const h = ALTURA - M.topo - M.base;
  const x = (i) => M.esq + (serie.length < 2 ? w / 2 : (i / (serie.length - 1)) * w);
  const y = (v) => M.topo + h - (v / teto) * h;
  const pts = valores.map((v, i) => [x(i), y(v)]);
  const ptsAnt = valoresAnt?.map((v, i) => [x(i), y(v)]);
  const passoRotulo = Math.max(1, Math.ceil(serie.length / Math.max(2, Math.floor(w / 64))));
  const ultimo = pts[pts.length - 1];
  // Hoje ainda não acabou: o último trecho fica apagado para a queda não parecer real
  const parcial = serie[serie.length - 1]?.dia === hoje && pts.length > 1;
  const ptsFechados = parcial ? pts.slice(0, -1) : pts;
  const total = valores.reduce((a, b) => a + b, 0);

  function aoMover (e) {
    const r = e.currentTarget.getBoundingClientRect();
    const i = Math.round(((e.clientX - r.left - M.esq) / Math.max(1, w)) * (serie.length - 1));
    setFoco(Math.max(0, Math.min(serie.length - 1, i)));
  }

  const opcoes = METRICAS.map((m) => ({ valor: m.chave, rotulo: m.rotulo.replace(' reveladas', '') }));
  return (
    <Cartao
      className="span-8"
      titulo={`${info.rotulo} por dia`}
      subtitulo={`${fmt(total)} no período${anterior ? ' · linha cinza: mesmo intervalo do período anterior' : ''}${parcial ? ' · hoje ainda em andamento' : ''}`}
      acoes={(
        <>
          <Segmentos pequeno rotulo="Métrica do gráfico" opcoes={opcoes} valor={metrica} aoMudar={aoMudarMetrica} />
          <button type="button" className="botao-icone" aria-pressed={tabela} onClick={() => setTabela(!tabela)}
            aria-label={tabela ? 'Ver como gráfico' : 'Ver como tabela'} title={tabela ? 'Ver como gráfico' : 'Ver como tabela'}>
            <Icone nome={tabela ? 'grafico' : 'tabela'} />
          </button>
        </>
      )}
    >
      {tabela ? (
        <div className="tabela-rolagem">
          <table className="tabela">
            <thead><tr><th>Dia</th><th>{info.rotulo}</th>{anterior && <th>Período anterior</th>}</tr></thead>
            <tbody>
              {serie.map((d, i) => (
                <tr key={d.dia}>
                  <td>{rotuloDia(d.dia, true)}</td><td>{fmt(d[metrica])}</td>
                  {anterior && <td>{fmt(valoresAnt[i])} <span className="muted">({rotuloDia(anterior[i].dia)})</span></td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grafico" ref={ref} style={{ height: ALTURA }}>
          {largura > 0 && (
            <svg width={largura} height={ALTURA} role="img"
              aria-label={`${info.rotulo} por dia: ${fmt(total)} no período, de ${rotuloDia(serie[0].dia)} a ${rotuloDia(serie[serie.length - 1].dia)}.`}
              onMouseMove={aoMover} onMouseLeave={() => setFoco(null)}>
              <defs>
                <linearGradient id="wash" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0" stopColor="var(--acento)" stopOpacity="0.22" />
                  <stop offset="1" stopColor="var(--acento)" stopOpacity="0.02" />
                </linearGradient>
              </defs>
              {ticks.map((t) => (
                <g key={t}>
                  <line x1={M.esq} x2={M.esq + w} y1={y(t)} y2={y(t)} className={t === 0 ? 'linha-base' : 'linha-grade'} />
                  <text x={M.esq - 8} y={y(t)} dy="0.32em" textAnchor="end" className="eixo-texto">{fmtCompacto(t)}</text>
                </g>
              ))}
              {serie.map((d, i) => (i % passoRotulo === 0 || i === serie.length - 1) && (serie.length - 1 - i >= passoRotulo / 2 || i === serie.length - 1) && (
                <text key={d.dia} x={x(i)} y={ALTURA - 8} textAnchor="middle" className="eixo-texto">{rotuloDia(d.dia)}</text>
              ))}
              {ptsAnt && <path d={caminho(ptsAnt)} className="linha-anterior" />}
              <path d={`${caminho(pts)}L${ultimo[0]},${y(0)}L${pts[0][0]},${y(0)}Z`} fill="url(#wash)" />
              <path d={caminho(ptsFechados)} className="linha-atual" />
              {parcial && <path d={caminho(pts.slice(-2))} className="linha-atual linha-parcial" />}
              {foco == null && (
                <>
                  <circle cx={ultimo[0]} cy={ultimo[1]} r="4.5" className={parcial ? 'ponto ponto-parcial' : 'ponto'} />
                  <text x={ultimo[0] + 8} y={ultimo[1]} dy="0.32em" className="rotulo-fim">{fmtCompacto(valores[valores.length - 1])}</text>
                  {parcial && <text x={ultimo[0] + 8} y={ultimo[1]} dy="1.6em" className="eixo-texto">hoje</text>}
                </>
              )}
              {foco != null && (
                <g>
                  <line x1={x(foco)} x2={x(foco)} y1={M.topo} y2={M.topo + h} className="mira" />
                  {ptsAnt && <circle cx={ptsAnt[foco][0]} cy={ptsAnt[foco][1]} r="4" className="ponto-anterior" />}
                  <circle cx={pts[foco][0]} cy={pts[foco][1]} r="5" className="ponto" />
                </g>
              )}
            </svg>
          )}
          {foco != null && (
            <Dica dica={{ x: x(foco), y: Math.min(pts[foco][1], ALTURA - 60), largura }}>
              <div className="dica-titulo">{rotuloDia(serie[foco].dia, true)}{parcial && foco === serie.length - 1 && ' · até agora'}</div>
              <div className="dica-linha"><span className="chave chave-atual" />{info.rotulo}<strong>{fmt(valores[foco])}</strong></div>
              {anterior && (
                <div className="dica-linha"><span className="chave chave-anterior" />{rotuloDia(anterior[foco].dia, true)}<strong>{fmt(valoresAnt[foco])}</strong></div>
              )}
            </Dica>
          )}
        </div>
      )}
      {anterior && !tabela && (
        <ul className="legenda" aria-label="Legenda">
          <li><span className="chave chave-atual" />Período atual</li>
          <li><span className="chave chave-anterior" />Período anterior</li>
        </ul>
      )}
    </Cartao>
  );
}
