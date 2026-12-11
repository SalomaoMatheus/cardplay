import { useState } from 'react';
import { Cartao, Segmentos, Vazio } from './ui.jsx';
import { fmt, fmtPct } from '../format.js';
import BARALHO from '../../../v2/src/cards.json';

const MOSTRAR = 8;

export default function Cartas ({ dados }) {
  const [ordem, setOrdem] = useState('mais');
  const contagem = new Map(dados.map((d) => [d.card, d.n]));
  const todas = BARALHO.map((c) => ({ ...c, n: contagem.get(c.id) ?? 0 }));
  const total = todas.reduce((a, c) => a + c.n, 0);
  const esperado = total / BARALHO.length; // se todas saíssem igual
  const lista = [...todas].sort((a, b) => (ordem === 'mais' ? b.n - a.n : a.n - b.n) || a.id - b.id).slice(0, MOSTRAR);
  const max = Math.max(1, ...todas.map((c) => c.n));
  const maiores = todas.filter((c) => c.type === 'major').reduce((a, c) => a + c.n, 0);

  return (
    <Cartao className="span-7" titulo="Cartas"
      subtitulo={total ? `${fmt(total)} cartas reveladas · ${fmtPct(maiores / total)} arcanos maiores (22 de 78 no baralho)` : 'Quais cartas mais aparecem'}
      acoes={<Segmentos pequeno rotulo="Ordenar cartas" valor={ordem} aoMudar={setOrdem}
        opcoes={[{ valor: 'mais', rotulo: 'Mais tiradas' }, { valor: 'menos', rotulo: 'Menos tiradas' }]} />}>
      {!total ? <Vazio /> : (
        <>
          <ol className="cartas">
            {lista.map((c, i) => (
              <li key={c.id} className="carta" title={`${c.name_pt}: ${fmt(c.n)} vezes`}>
                <span className="carta-pos">{i + 1}</span>
                <img src={c.path.replace('./', '/')} alt="" loading="lazy" width="30" height="52" />
                <span className="carta-nome">{c.name_pt}<small>{c.type === 'major' ? 'Arcano maior' : 'Arcano menor'}</small></span>
                <span className="barra-trilho">
                  <span className="barra" style={{ width: `${(c.n / max) * 100}%` }} />
                  <span className="marca-esperado" style={{ left: `${(esperado / max) * 100}%` }} />
                </span>
                <span className="barra-valor">{fmt(c.n)}<small>{c.n >= esperado ? '+' : '−'}{fmtPct(Math.abs(c.n / esperado - 1))}</small></span>
              </li>
            ))}
          </ol>
          <p className="nota"><span className="marca-legenda" /> média se todas as cartas saíssem igual ({fmt(Math.round(esperado))}); o % compara cada carta com ela</p>
        </>
      )}
    </Cartao>
  );
}
