import Icone from './Icone.jsx';
import { fmtPct } from '../format.js';

export function Cartao ({ titulo, subtitulo, acoes, className = '', children }) {
  return (
    <section className={`cartao ${className}`}>
      <header className="cartao-topo">
        <div>
          <h2>{titulo}</h2>
          {subtitulo && <p className="cartao-sub">{subtitulo}</p>}
        </div>
        {acoes && <div className="cartao-acoes">{acoes}</div>}
      </header>
      {children}
    </section>
  );
}

// Variação contra o período anterior: seta + texto, nunca só a cor
export function Variacao ({ valor, rotulo = 'vs. período anterior' }) {
  if (valor == null) return <span className="variacao neutra">sem base de comparação</span>;
  const estavel = Math.abs(valor) < 0.005;
  const classe = estavel ? 'neutra' : valor > 0 ? 'boa' : 'ruim';
  return (
    <span className={`variacao ${classe}`}>
      {!estavel && <Icone nome={valor > 0 ? 'subiu' : 'desceu'} tamanho={14} />}
      <strong>{estavel ? 'estável' : `${valor > 0 ? '+' : '−'}${fmtPct(Math.abs(valor), Math.abs(valor) < 0.1 ? 1 : 0)}`}</strong>
      <span className="variacao-rotulo">{rotulo}</span>
    </span>
  );
}

// Abas/segmentos de escolha única
export function Segmentos ({ opcoes, valor, aoMudar, rotulo, pequeno = false }) {
  return (
    <div className={`segmentos ${pequeno ? 'pequeno' : ''}`} role="group" aria-label={rotulo}>
      {opcoes.map((o) => (
        <button key={o.valor} type="button" aria-pressed={o.valor === valor} onClick={() => aoMudar(o.valor)}>
          {o.rotulo}
          {o.extra != null && <span className="segmento-extra">{o.extra}</span>}
        </button>
      ))}
    </div>
  );
}

// Dica flutuante posicionada dentro do contêiner do gráfico (que precisa de position: relative)
export function Dica ({ dica, children }) {
  if (!dica) return null;
  const { x, y, largura } = dica;
  const paraEsquerda = largura && x > largura - 180;
  return (
    <div className="dica" role="status" style={{ left: x, top: y, transform: `translate(${paraEsquerda ? 'calc(-100% - 14px)' : '14px'}, -50%)` }}>
      {children}
    </div>
  );
}

export function Vazio ({ children = 'Sem dados neste período.' }) {
  return <p className="vazio">{children}</p>;
}
