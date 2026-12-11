import { useCallback, useEffect, useMemo, useState } from 'react';
import Icone from './components/Icone.jsx';
import { Segmentos } from './components/ui.jsx';
import Kpis from './components/Kpis.jsx';
import GraficoDiario from './components/GraficoDiario.jsx';
import Engajamento from './components/Engajamento.jsx';
import { Dispositivos, Tiragens } from './components/Barras.jsx';
import Cartas from './components/Cartas.jsx';
import Horarios from './components/Horarios.jsx';
import MapaCliques from './components/MapaCliques.jsx';
import { diasEntre, rotuloDia, somarDias } from './format.js';

const PERIODOS = [
  { valor: 7, rotulo: '7 dias' },
  { valor: 30, rotulo: '30 dias' },
  { valor: 90, rotulo: '90 dias' },
  { valor: 0, rotulo: 'Tudo' },
];
const ZERO = { acessos: 0, sessoes: 0, tiragens: 0, cartas: 0, cliques: 0 };

// O período fica na URL (?dias=30) para dar para recarregar ou guardar o link
function diasDaUrl () {
  const d = Number(new URLSearchParams(location.search).get('dias'));
  return PERIODOS.some((p) => p.valor === d) && new URLSearchParams(location.search).has('dias') ? d : 30;
}

// Série com todos os dias do período (zero onde não houve evento) e o período anterior alinhado
function montarSeries (dados) {
  const { meta, diario, dias } = dados;
  if (!meta.inicio) return { serie: [], anterior: null };
  const porDia = new Map(diario.map((d) => [d.dia, d]));
  const n = diasEntre(meta.inicio, meta.hoje) + 1;
  const linha = (dia) => ({ ...ZERO, ...porDia.get(dia), dia });
  const serie = Array.from({ length: n }, (_, i) => linha(somarDias(meta.inicio, i)));
  const anterior = dias ? Array.from({ length: n }, (_, i) => linha(somarDias(meta.inicio, i - dias))) : null;
  return { serie, anterior };
}

export default function App () {
  const [dias, setDias] = useState(diasDaUrl);
  const [dados, setDados] = useState(null);
  const [erro, setErro] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [metrica, setMetrica] = useState('acessos');

  const carregar = useCallback(async (d) => {
    setCarregando(true);
    setErro(null);
    try {
      const res = await fetch(`/api/estatisticas?dias=${d}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.erro ?? `erro ${res.status}`);
      setDados(json);
    } catch (e) {
      setErro(e.message);
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    const url = new URL(location.href);
    url.searchParams.set('dias', dias);
    history.replaceState(null, '', url);
    carregar(dias);
  }, [dias, carregar]);

  const { serie, anterior } = useMemo(() => (dados ? montarSeries(dados) : { serie: [], anterior: null }), [dados]);
  const atualizado = dados && new Date(dados.geradoEm).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

  return (
    <div className="pagina">
      <header className="topo">
        <div className="marca">
          <span className="marca-simbolo" aria-hidden="true"><Icone nome="estrela" tamanho={18} /></span>
          <div>
            <h1>Tarot Online</h1>
            <p>Painel de uso{dados?.meta?.desde && <> · dados desde {rotuloDia(dados.meta.desde)}/{dados.meta.desde.slice(0, 4)}</>}</p>
          </div>
        </div>
        <div className="topo-controles">
          {dados && (
            <span className={`fonte fonte-${dados.fonte}`} title={dados.fonte === 'demo' ? 'Sem CLOUDFLARE_API_TOKEN/ACCOUNT_ID no .env (ou npm run demo): números inventados' : 'Lido agora do D1 da Cloudflare'}>
              <span className="fonte-ponto" aria-hidden="true" />
              {dados.fonte === 'demo' ? 'Dados de exemplo' : 'Produção (D1)'}
            </span>
          )}
          <Segmentos rotulo="Período" opcoes={PERIODOS} valor={dias} aoMudar={setDias} />
          <button type="button" className="botao" onClick={() => carregar(dias)} disabled={carregando}>
            <Icone nome="atualizar" className={carregando ? 'girando' : ''} />
            <span>{carregando ? 'Carregando…' : atualizado ? `Atualizado ${atualizado}` : 'Atualizar'}</span>
          </button>
        </div>
      </header>

      {erro && (
        <div className="erro" role="alert">
          <Icone nome="alerta" />
          <div>
            <strong>Não deu para carregar os dados.</strong>
            <p>{erro}</p>
          </div>
          <button type="button" className="botao" onClick={() => carregar(dias)}>Tentar de novo</button>
        </div>
      )}

      {!dados && !erro && <Esqueleto />}

      {dados && (
        <main className={`grade ${carregando ? 'recarregando' : ''}`} aria-busy={carregando}>
          <Kpis totais={dados.totais} serie={serie} selecionada={metrica} aoSelecionar={setMetrica} />
          {serie.length > 0 && <GraficoDiario serie={serie} anterior={anterior} metrica={metrica} aoMudarMetrica={setMetrica} hoje={dados.meta.hoje} />}
          <Engajamento totais={dados.totais} />
          <Tiragens dados={dados.tiragens} />
          <Dispositivos dados={dados.telas} />
          <Cartas dados={dados.cartas} />
          <MapaCliques dados={dados.cliques} />
          <Horarios dados={dados.horarios} />
        </main>
      )}

      <footer className="rodape">
        Sem IP nem cookie: cada sessão é uma aba do navegador. Testes automáticos (teste-e2e-*) ficam de fora. Horários em Brasília.
      </footer>
    </div>
  );
}

function Esqueleto () {
  return (
    <div className="grade" aria-hidden="true">
      <div className="kpis">{Array.from({ length: 5 }, (_, i) => <div key={i} className="esqueleto" style={{ height: 112 }} />)}</div>
      <div className="esqueleto span-8" style={{ height: 360 }} />
      <div className="esqueleto span-4" style={{ height: 360 }} />
    </div>
  );
}
