# Sua Santarém

Portal público de transparência de Santarém (PA) que reúne dados oficiais da Câmara Municipal (SAPL) e da Prefeitura (Portal da Transparência). O frontend exibe apenas dados reais obtidos das APIs públicas — nenhum valor é mockado ou preenchido manualmente.

## O que o MVP oferece

- **Câmara / Vereadores**: lista da legislatura atual, presenças, faltas com justificativas, votações nominais e projetos de lei de autoria de cada vereador.
- **Prefeito e autoridades**: documentos oficiais da estrutura organizacional e status real da agenda do prefeito na API da Prefeitura.
- **Gastos**: estimativa anual (pago, empenhado, liquidado e dotação), diferença entre exercícios, comparação mês a mês, maiores unidades orçamentárias e comprovantes de pagamento em PDF.
- **Licitações e contratos**: processos licitatórios, anexos, contratos, valores, favorecidos e links para os PDFs oficiais.
- **Busca**: pesquisa nos snapshots oficiais carregados de vereadores, projetos, gastos, comprovantes, licitações e contratos.

## Arquitetura

- **Frontend**: Vite 8 + React 19 + TypeScript + Material UI 9, com roteamento por hash (`#/camara`, `#/gastos`, etc.). Consome somente `/api/mvp/*`.
- **Backend**: funções serverless da Vercel em `api/` (`health`, `santarem` e `mvp`), com lógica compartilhada em `server/`.
- **Cache em duas camadas**: Redis (hot cache, chave `mvp:*` com TTL) com fallback para PostgreSQL/Neon (`api_cache`, JSONB). Se nenhum snapshot existir, a API responde `503 snapshot_not_ready` e o frontend informa que os dados ainda não foram sincronizados.
- **Sincronização**: `scripts/sync.ts` consulta as APIs oficiais, monta os snapshots e grava em PostgreSQL + Redis.
- **Banco**: Neon Postgres (tabela `api_cache` criada por `scripts/migrate.ts`).

## Limite de requisições aos provedores

As APIs da Prefeitura e do SAPL têm limite próximo de 60 requisições por minuto. O script de sincronização aplica uma fila serializada com janela deslizante de 60 segundos:

- Prefeitura: máximo **45 req/min**
- SAPL (Câmara): máximo **50 req/min**
- Retentativa única para falhas transitórias (rede, HTTP 5xx/429)

Além disso, o sync roda apenas no GitHub Actions (agendado a cada 6 horas ou disparo manual) com `concurrency` para impedir execuções simultâneas. Não execute o sync local em paralelo com o workflow.

## Variáveis de ambiente

Copie os nomes abaixo para `.env.local` (arquivo ignorado pelo git; nunca commite valores):

| Variável | Uso |
|----------|-----|
| `DATABASE_URL` | Conexão PostgreSQL do Neon (runtime, migrate e sync) |
| `REDIS_URL` | Conexão Redis (runtime e sync) |

Na Vercel, essas variáveis estão configuradas em Production, Preview e Development. No GitHub Actions, ficam nos secrets `DATABASE_URL` e `REDIS_URL`.

## Desenvolvimento local

```bash
npm install
npm run db:migrate   # garante a tabela api_cache
npm run dev          # API em http://127.0.0.1:3001 + Vite em http://localhost:5173
```

Outros comandos:

```bash
npm run lint         # ESLint
npm run build        # tsc -b && vite build
npm run sync         # sincronização manual (respeita os limites por minuto)
```

## CI/CD (GitHub Actions)

- **`.github/workflows/ci.yml`**: em `push`/`pull_request` para `main`, instala dependências com `npm ci`, roda lint e build. Ações fixadas por commit SHA e permissões mínimas (`contents: read`).
- **`.github/workflows/sync.yml`**: agendado a cada 6 horas (`cron: 17 */6 * * *`) e via `workflow_dispatch`; executa `db:migrate` e `sync` com `DATABASE_URL`/`REDIS_URL` injetados por secrets, timeout de 15 minutos, sem cache de dependências e sem execuções concorrentes.
- **Vercel**: integração com o repositório GitHub; cada push em `main` gera deploy de produção em `https://sua-santarem.vercel.app`.

## Endpoints

- `GET /api/health` — verifica conexão com o PostgreSQL.
- `GET /api/mvp/vereadores` — legislatura, total e dados por vereador.
- `GET /api/mvp/prefeito` — autoridades e status da agenda.
- `GET /api/mvp/gastos` — resumo do mês, unidades e comprovantes.
- `GET /api/mvp/gastos-anuais` — totais anuais, diferenças e meses.
- `GET /api/mvp/licitacoes` — licitações e contratos.
- `GET /api/santarem/*` — proxy com cache para endpoints das APIs oficiais.

Respostas dos snapshots incluem `x-cache: HIT` e `x-cache-source: redis|postgres`.

## Limitações conhecidas

- O endpoint oficial de agenda do prefeito retorna 404 na API do Portal da Transparência. A página do Prefeito registra essa indisponibilidade e não exibe compromissos estimados.
- Apenas os pagamentos que possuem ordem de pagamento em PDF disponível na API são exibidos como comprovantes.
- O ano corrente é marcado como parcial; as diferenças comparam os totais já publicados, sem projeção.
- O servidor local lê as variáveis de `.env.local`; o workflow do GitHub Actions usa apenas os secrets configurados no repositório.
