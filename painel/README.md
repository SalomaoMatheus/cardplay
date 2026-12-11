# Painel de uso

Painel local (React + Vite) com os números da telemetria do site v2: acessos, sessões, tiragens, cartas,
dispositivos, horários e mapa de calor dos cliques. Substitui o antigo `api/stats.mjs`.

```bash
cd painel
npm install
npm run dev     # dados reais do D1 (lê CLOUDFLARE_API_TOKEN e CLOUDFLARE_ACCOUNT_ID do .env da raiz)
npm run demo    # dados inventados, para mexer no visual sem token
```

Abre em http://localhost:5180. Sem token no `.env`, cai sozinho nos dados de exemplo (o selo no topo avisa).
A consulta ao D1 roda no Node do Vite (`server/`); o token nunca chega ao navegador. Nada é publicado: o painel
não entra no build do site nem no Docker.
