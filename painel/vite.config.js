// Painel de uso do Tarot Online. Roda só local: `npm run dev` e abrir o endereço que o Vite mostrar.
// A rota /api/estatisticas consulta o D1 aqui no Node, com o token do .env da raiz do projeto;
// o navegador nunca vê o token. Sem token (ou com `npm run demo`), usa dados de exemplo.

import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { carregarEstatisticas, PERIODOS } from './server/queries.js';
import { fonteD1, fonteDemo } from './server/fontes.js';

const aqui = (path) => fileURLToPath(new URL(path, import.meta.url));

function apiEstatisticas () {
  let fonte;
  return {
    name: 'painel-api',
    configureServer (server) {
      const env = { ...loadEnv('', aqui('..'), 'CLOUDFLARE_'), ...process.env };
      const demo = env.PAINEL_DEMO === '1' || !env.CLOUDFLARE_API_TOKEN || !env.CLOUDFLARE_ACCOUNT_ID;
      fonte = demo
        ? { tipo: 'demo', query: fonteDemo({ migration: aqui('../api/migrations/0001_events.sql') }) }
        : { tipo: 'd1', query: fonteD1({ token: env.CLOUDFLARE_API_TOKEN, account: env.CLOUDFLARE_ACCOUNT_ID, wranglerToml: aqui('../api/wrangler.toml') }) };
      server.config.logger.info(`  Painel: dados ${demo ? 'de EXEMPLO (sem CLOUDFLARE_API_TOKEN/ACCOUNT_ID ou PAINEL_DEMO=1)' : 'do D1 de produção'}`);

      server.middlewares.use('/api/estatisticas', async (req, res) => {
        const dias = Number(new URL(req.url, 'http://x').searchParams.get('dias') ?? 30);
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        if (!PERIODOS.includes(dias)) {
          res.statusCode = 400;
          return res.end(JSON.stringify({ erro: 'período inválido' }));
        }
        try {
          const dados = await carregarEstatisticas(fonte.query, dias);
          res.end(JSON.stringify({ fonte: fonte.tipo, geradoEm: Date.now(), ...dados }));
        } catch (err) {
          res.statusCode = 502;
          res.end(JSON.stringify({ erro: err.message }));
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), apiEstatisticas()],
  publicDir: aqui('../v2/static'), // imagens das cartas e a fonte Cinzel do site
  server: {
    port: 5180,
    strictPort: true,
    open: !process.env.CI,
    fs: { allow: [aqui('.'), aqui('../v2/src/cards.json')] }, // nomes das cartas vêm do site
  },
});
