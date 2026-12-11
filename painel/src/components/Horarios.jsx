import { useState } from 'react';
import { Cartao, Dica, Vazio } from './ui.jsx';
import { RAMPA, SEMANA, SEMANA_LONGA, corDaRampa, fmt } from '../format.js';

// Ordem de leitura: segunda a domingo
const LINHAS = [1, 2, 3, 4, 5, 6, 0];

export default function Horarios ({ dados }) {
  const [dica, setDica] = useState(null);
  const n = new Map(dados.map((d) => [`${d.semana}-${d.hora}`, d.n]));
  const max = Math.max(0, ...dados.map((d) => d.n));
  const total = dados.reduce((a, d) => a + d.n, 0);
  const pico = dados.reduce((a, d) => (d.n > (a?.n ?? -1) ? d : a), null);

  function mostrar (e, semana, hora) {
    const caixa = e.currentTarget.closest('.horarios').getBoundingClientRect();
    const r = e.currentTarget.getBoundingClientRect();
    setDica({ x: r.left - caixa.left + r.width / 2, y: r.top - caixa.top + r.height / 2, largura: caixa.width, semana, hora });
  }

  return (
    <Cartao className="span-12" titulo="Quando acessam"
      subtitulo={pico ? `Pico: ${SEMANA_LONGA[pico.semana]} entre ${pico.hora}h e ${pico.hora + 1}h (horário de Brasília)` : 'Acessos por dia da semana e hora'}>
      {!total ? <Vazio /> : (
        <div className="horarios" onMouseLeave={() => setDica(null)}>
          <div className="horarios-grade" role="table" aria-label="Acessos por dia da semana e hora">
            {LINHAS.map((s) => (
              <div key={s} className="horarios-linha" role="row">
                <span className="horarios-dia" role="rowheader">{SEMANA[s]}</span>
                {Array.from({ length: 24 }, (_, h) => {
                  const v = n.get(`${s}-${h}`) ?? 0;
                  return (
                    <span key={h} role="cell" tabIndex={-1} className="horarios-celula"
                      aria-label={`${SEMANA_LONGA[s]}, ${h}h: ${fmt(v)} acessos`}
                      style={{ background: v ? corDaRampa(v / max) : undefined }}
                      onMouseEnter={(e) => mostrar(e, s, h)} />
                  );
                })}
              </div>
            ))}
            <div className="horarios-linha horarios-eixo" aria-hidden="true">
              <span className="horarios-dia" />
              {Array.from({ length: 24 }, (_, h) => <span key={h}>{h % 3 === 0 ? `${h}h` : ''}</span>)}
            </div>
          </div>
          <div className="rampa-legenda" aria-hidden="true">
            <span>menos</span>
            <span className="rampa">{RAMPA.map((c) => <i key={c} style={{ background: c }} />)}</span>
            <span>mais</span>
          </div>
          {dica && (
            <Dica dica={dica}>
              <div className="dica-titulo">{SEMANA_LONGA[dica.semana]}, {dica.hora}h–{dica.hora + 1}h</div>
              <div className="dica-linha">Acessos<strong>{fmt(n.get(`${dica.semana}-${dica.hora}`) ?? 0)}</strong></div>
            </Dica>
          )}
        </div>
      )}
    </Cartao>
  );
}
