// Telemetria de uso anônima: acessos, tiragens, cartas e cliques, enviados em lotes para o Worker em api/.
// Sem cookie nem id persistente: o id vale só para esta aba (sessionStorage). Falhas de envio são ignoradas.

const ENDPOINT = 'https://cardplay-telemetria.cardplay-telemetria.workers.dev/';
const MAX_BATCH = 50; // limite do Worker
const SESSION_KEY = 'cardplay:session';

type TelemetryEvent =
  | { t: 'acesso', screen: string }
  | { t: 'tiragem', spread: string }
  | { t: 'carta', card: number, spread?: string }
  | { t: 'clique', x: number, y: number, screen: string };

const queue: (TelemetryEvent & { ts: number })[] = [];
let currentSpread: string | undefined;

function sessionId (): string {
  const fresh = crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  try {
    const stored = sessionStorage.getItem(SESSION_KEY);
    if (stored) return stored;
    sessionStorage.setItem(SESSION_KEY, fresh);
  } catch {
    // sessionStorage bloqueado: o id vale só para esta página
  }
  return fresh;
}

const session = sessionId();

// Faixa de largura de tela, sem guardar o tamanho exato
function screenBand (): string {
  const width = window.innerWidth;
  if (width < 480) return 'xs';
  if (width < 768) return 'sm';
  if (width < 1024) return 'md';
  if (width < 1440) return 'lg';
  return 'xl';
}

function flush () {
  while (queue.length > 0) {
    const body = JSON.stringify({ s: session, e: queue.splice(0, MAX_BATCH) });
    try {
      navigator.sendBeacon(ENDPOINT, body); // text/plain: não dispara preflight de CORS
    } catch {
      // sem telemetria, segue a vida
    }
  }
}

function track (event: TelemetryEvent) {
  queue.push({ ...event, ts: Date.now() });
  if (queue.length >= MAX_BATCH) flush();
}

function trackReading (spread: string) {
  currentSpread = spread;
  track({ t: 'tiragem', spread });
}

function trackCard (card: number) {
  track(currentSpread ? { t: 'carta', card, spread: currentSpread } : { t: 'carta', card });
}

// Envia o que estiver na fila quando a página sai de vista (troca de aba, fechar, navegar)
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') flush();
});
window.addEventListener('pagehide', flush);

// Cliques em qualquer lugar da tela, como posição relativa ao canvas (0 a 1), para o mapa de calor
const canvas = document.getElementById('pixi-canvas') as HTMLCanvasElement;
window.addEventListener('pointerdown', (event) => {
  const rect = canvas.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return;
  const x = (event.clientX - rect.left) / rect.width;
  const y = (event.clientY - rect.top) / rect.height;
  if (x < 0 || x > 1 || y < 0 || y > 1) return;
  track({ t: 'clique', x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100, screen: screenBand() });
}, { capture: true, passive: true });

track({ t: 'acesso', screen: screenBand() });

export { trackReading, trackCard };
