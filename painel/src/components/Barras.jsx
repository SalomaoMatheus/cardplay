import { Cartao, Vazio } from './ui.jsx';
import Icone from './Icone.jsx';
import { fmt, fmtPct } from '../format.js';

// Lista de barras horizontais: rótulo, barra, valor e participação
export function ListaBarras ({ linhas, total }) {
  if (!linhas.length || !total) return <Vazio />;
  const max = Math.max(...linhas.map((l) => l.n));
  return (
    <ul className="barras">
      {linhas.map((l) => (
        <li key={l.chave} className="barra-linha" title={`${l.rotulo}: ${fmt(l.n)} (${fmtPct(l.n / total, 1)})`}>
          <span className="barra-rotulo">
            {l.icone && <Icone nome={l.icone} />}
            <span>{l.rotulo}{l.detalhe && <small>{l.detalhe}</small>}</span>
          </span>
          <span className="barra-trilho"><span className="barra" style={{ width: `${(l.n / max) * 100}%` }} /></span>
          <span className="barra-valor">{fmt(l.n)}<small>{fmtPct(l.n / total)}</small></span>
        </li>
      ))}
    </ul>
  );
}

const TIRAGENS = {
  threeCards: { rotulo: 'Passado · Presente · Futuro', detalhe: '3 cartas' },
  oneCard: { rotulo: '1 Carta Aleatória', detalhe: '1 carta' },
  threeRandom: { rotulo: '3 Cartas Aleatórias', detalhe: '3 cartas' },
  majorMinor: { rotulo: 'Arcano Maior e Menor', detalhe: '2 cartas' },
  hermeticLaws: { rotulo: '7 Leis Herméticas', detalhe: '10 cartas' },
  free: { rotulo: 'Tiragem livre', detalhe: 'quantas quiser' },
};

export function Tiragens ({ dados }) {
  const total = dados.reduce((a, d) => a + d.n, 0);
  const linhas = dados.map((d) => ({ chave: d.spread, n: d.n, ...(TIRAGENS[d.spread] ?? { rotulo: d.spread }) }));
  const lider = linhas[0];
  return (
    <Cartao className="span-6" titulo="Tiragens por tipo"
      subtitulo={lider ? `${lider.rotulo} lidera com ${fmtPct(lider.n / total)} das leituras` : 'Qual leitura o pessoal escolhe'}>
      <ListaBarras linhas={linhas} total={total} />
    </Cartao>
  );
}

export const TELAS = {
  xs: { rotulo: 'Celular', detalhe: 'até 479 px', icone: 'celular' },
  sm: { rotulo: 'Celular grande', detalhe: '480–767 px', icone: 'celular' },
  md: { rotulo: 'Tablet', detalhe: '768–1023 px', icone: 'tablet' },
  lg: { rotulo: 'Notebook', detalhe: '1024–1439 px', icone: 'notebook' },
  xl: { rotulo: 'Tela grande', detalhe: '1440 px ou mais', icone: 'monitor' },
};

export function Dispositivos ({ dados }) {
  const total = dados.reduce((a, d) => a + d.n, 0);
  const n = (k) => dados.find((d) => d.screen === k)?.n ?? 0;
  const linhas = Object.keys(TELAS).map((k) => ({ chave: k, n: n(k), ...TELAS[k] }));
  const celular = (n('xs') + n('sm')) / (total || 1);
  return (
    <Cartao className="span-6" titulo="Dispositivos"
      subtitulo={total ? `${fmtPct(celular)} dos acessos vêm de celular (pela largura da tela)` : 'Largura da tela de quem acessa'}>
      <ListaBarras linhas={linhas} total={total} />
    </Cartao>
  );
}
