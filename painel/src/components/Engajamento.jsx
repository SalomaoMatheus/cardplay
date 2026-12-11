import { Cartao, Variacao } from './ui.jsx';
import { fmtDecimal, fmtPct, variacao } from '../format.js';

const razao = (a, b) => (b ? a / b : 0);

export default function Engajamento ({ totais }) {
  const { atual, anterior } = totais;
  const comTiragem = razao(atual.sessoesComTiragem, atual.sessoes);
  const itens = [
    {
      rotulo: 'Sessões que tiraram cartas',
      valor: fmtPct(comTiragem),
      ajuda: 'Quem abriu o site e fez ao menos uma tiragem',
      medidor: comTiragem,
      var: anterior && variacao(comTiragem, razao(anterior.sessoesComTiragem, anterior.sessoes)),
    },
    {
      rotulo: 'Tiragens por sessão',
      valor: fmtDecimal(razao(atual.tiragens, atual.sessoes)),
      ajuda: 'Média de leituras em cada visita',
      var: anterior && variacao(razao(atual.tiragens, atual.sessoes), razao(anterior.tiragens, anterior.sessoes)),
    },
    {
      rotulo: 'Cartas por tiragem',
      valor: fmtDecimal(razao(atual.cartas, atual.tiragens)),
      ajuda: 'Quantas cartas cada leitura revela',
      var: anterior && variacao(razao(atual.cartas, atual.tiragens), razao(anterior.cartas, anterior.tiragens)),
    },
  ];
  return (
    <Cartao className="span-4" titulo="Engajamento" subtitulo="O quanto cada visita rende">
      <div className="engajamento">
        {itens.map((it) => (
          <div key={it.rotulo} className="eng-item">
            <div className="eng-topo">
              <span className="eng-rotulo">{it.rotulo}</span>
              <span className="eng-valor">{it.valor}</span>
            </div>
            {it.medidor != null && (
              <div className="medidor" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(it.medidor * 100)} aria-label={it.rotulo}>
                <span style={{ width: `${it.medidor * 100}%` }} />
              </div>
            )}
            <div className="eng-base">
              <span className="muted">{it.ajuda}</span>
              {anterior && <Variacao valor={it.var} rotulo="" />}
            </div>
          </div>
        ))}
      </div>
    </Cartao>
  );
}
