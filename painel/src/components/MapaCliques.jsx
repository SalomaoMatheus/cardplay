import { useEffect, useMemo, useRef, useState } from 'react';
import { Cartao, Dica, Vazio } from './ui.jsx';
import { TELAS } from './Barras.jsx';
import { RAMPA, fmt, fmtPct } from '../format.js';
import { useLargura } from '../hooks.js';

// Proporção aproximada da tela em cada faixa, só para o desenho não ficar distorcido
const PROPORCAO = { todas: [4, 3], xs: [9, 19], sm: [3, 4], md: [4, 3], lg: [16, 10], xl: [16, 9] };
const ALTURA_MAX = 440;
const CELULA = 0.05; // a dica soma os cliques num quadrado de 5% em volta do cursor

// Paleta de 256 tons para colorir a densidade: transparente -> violeta -> lavanda
function paletaCalor () {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 1;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 256, 0);
  RAMPA.forEach((cor, i) => grad.addColorStop(0.08 + (i / (RAMPA.length - 1)) * 0.92, cor));
  grad.addColorStop(0, 'rgba(42,34,69,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 1);
  return g.getImageData(0, 0, 256, 1).data;
}

export default function MapaCliques ({ dados }) {
  const [faixa, setFaixa] = useState('todas');
  const [dica, setDica] = useState(null);
  const [ref, largura] = useLargura();
  const canvas = useRef(null);

  const porFaixa = useMemo(() => {
    const soma = { todas: 0 };
    for (const p of dados) { soma.todas += p.n; soma[p.screen] = (soma[p.screen] ?? 0) + p.n; }
    return soma;
  }, [dados]);
  const pontos = useMemo(() => dados.filter((p) => faixa === 'todas' || p.screen === faixa), [dados, faixa]);
  const total = porFaixa[faixa] ?? 0;

  const [pw, ph] = PROPORCAO[faixa];
  const escala = Math.min(largura / pw, ALTURA_MAX / ph);
  const W = Math.max(0, Math.floor(pw * escala));
  const H = Math.max(0, Math.floor(ph * escala));

  useEffect(() => {
    const c = canvas.current;
    if (!c || !W || !H) return;
    const dpr = window.devicePixelRatio || 1;
    c.width = W * dpr; c.height = H * dpr;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, c.width, c.height);
    if (!pontos.length) return;
    // 1) densidade numa grade pequena com núcleo gaussiano; 2) normaliza pelo pico; 3) colore e amplia suavizado
    const gw = Math.max(20, Math.round(W / 4)), gh = Math.max(20, Math.round(H / 4));
    const dens = new Float32Array(gw * gh);
    const raio = Math.max(2, Math.round(Math.min(gw, gh) * 0.045));
    const sigma2 = 2 * (raio / 2) ** 2;
    for (const p of pontos) {
      const px = p.x * (gw - 1), py = p.y * (gh - 1);
      for (let dy = -raio * 2; dy <= raio * 2; dy++) {
        const yy = Math.round(py) + dy;
        if (yy < 0 || yy >= gh) continue;
        for (let dx = -raio * 2; dx <= raio * 2; dx++) {
          const xx = Math.round(px) + dx;
          if (xx < 0 || xx >= gw) continue;
          dens[yy * gw + xx] += p.n * Math.exp(-((xx - px) ** 2 + (yy - py) ** 2) / sigma2);
        }
      }
    }
    let max = 0;
    for (const v of dens) if (v > max) max = v;
    const paleta = paletaCalor();
    const pequeno = document.createElement('canvas');
    pequeno.width = gw; pequeno.height = gh;
    const pctx = pequeno.getContext('2d');
    const img = pctx.createImageData(gw, gh);
    for (let i = 0; i < dens.length; i++) {
      const t = Math.sqrt(dens[i] / max); // raiz: áreas medianas continuam visíveis
      if (t < 0.04) continue;
      const k = Math.min(255, Math.round(t * 255)) * 4;
      img.data[i * 4] = paleta[k]; img.data[i * 4 + 1] = paleta[k + 1]; img.data[i * 4 + 2] = paleta[k + 2];
      img.data[i * 4 + 3] = Math.min(235, 40 + t * 230);
    }
    pctx.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(pequeno, 0, 0, c.width, c.height);
  }, [pontos, W, H]);

  function aoMover (e) {
    const r = e.currentTarget.getBoundingClientRect();
    const fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height;
    let n = 0;
    for (const p of pontos) if (Math.abs(p.x - fx) <= CELULA / 2 && Math.abs(p.y - fy) <= CELULA / 2) n += p.n;
    setDica({ x: e.clientX - r.left + (ref.current.clientWidth - W) / 2, y: e.clientY - r.top, largura: ref.current.clientWidth, n });
  }

  const opcoes = [{ valor: 'todas', rotulo: 'Todas as telas' }, ...Object.entries(TELAS).map(([k, t]) => ({ valor: k, rotulo: t.rotulo }))];

  return (
    <Cartao className="span-5" titulo="Onde clicam"
      subtitulo={`${fmt(total)} cliques ${faixa === 'todas' ? 'em todas as telas' : `em ${TELAS[faixa].rotulo.toLowerCase()} (${fmtPct(total / (porFaixa.todas || 1))})`}`}>
      <div className="mapa-controles">
        <label className="seletor">
          <span className="visualmente-oculto">Tamanho de tela</span>
          <select value={faixa} onChange={(e) => setFaixa(e.target.value)}>
            {opcoes.map((o) => <option key={o.valor} value={o.valor}>{o.rotulo} · {fmt(porFaixa[o.valor] ?? 0)}</option>)}
          </select>
        </label>
        <div className="rampa-legenda" aria-hidden="true">
          <span>menos</span><span className="rampa">{RAMPA.map((c) => <i key={c} style={{ background: c }} />)}</span><span>mais</span>
        </div>
      </div>
      <div className="mapa" ref={ref}>
        {!total ? <Vazio>Sem cliques nesta faixa de tela.</Vazio> : (
          <div className="mapa-tela" style={{ width: W, height: H }} onMouseMove={aoMover} onMouseLeave={() => setDica(null)}>
            <canvas ref={canvas} style={{ width: W, height: H }} role="img"
              aria-label={`Mapa de calor de ${fmt(total)} cliques na mesa do tarot`} />
          </div>
        )}
        {dica && (
          <Dica dica={dica}>
            <div className="dica-linha">Cliques nesta área<strong>{fmt(dica.n)}</strong></div>
          </Dica>
        )}
      </div>
    </Cartao>
  );
}
