# Sua Santarém

Portal público de transparência de Santarém (PA) que reúne dados oficiais da Câmara Municipal (SAPL) e da Prefeitura (Portal da Transparência). O frontend exibe apenas dados reais obtidos das APIs públicas — nenhum valor é mockado ou preenchido manualmente.

## O que o portal oferece

- **Câmara / Vereadores**: grade paginada da legislatura atual com a foto oficial de cada vereador (campo `fotografia` do SAPL); no perfil de cada vereador, abas de faltas com justificativas, votações nominais, projetos de lei e leis orgânicas, com filtro por ano e mês (mês exibido apenas quando o registro tem data completa) e paginação em todas as listas. A aba de Leis Orgânicas reúne a Lei Orgânica municipal, as Emendas promulgadas (normas jurídicas do SAPL) e os PELO de autoria do vereador, com link para o PDF oficial e vínculo entre PELO e emenda quando aplicável.
- **Prefeito e autoridades**: documentos oficiais da estrutura organizacional e status real da agenda do prefeito na API da Prefeitura.
- **Gastos**: estimativa anual (pago, empenhado, liquidado e dotação), diferença entre exercícios, comparação mês a mês, unidades orçamentárias paginadas e comprovantes de pagamento em PDF com busca e paginação.
- **Licitações e contratos**: processos licitatórios, anexos, contratos, valores, favorecidos e links para os PDFs oficiais, com busca e paginação.
- **Busca**: pesquisa nos dados oficiais carregados de vereadores, projetos, gastos, comprovantes, licitações e contratos, com filtro por portal e resultados paginados por grupo.
- **Acessibilidade**: diálogo com modo escuro, alto contraste, ajuste de tamanho de fonte e restauração de padrões, persistido em `localStorage` (`sua-santarem:preferencias`). O Mapa do Site abre um diálogo com todas as seções do portal.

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
- `GET /api/mvp/vereadores` — legislatura, total e dados por vereador (incluindo `foto`, faltas, votações, projetos e PELO `leisOrganicas`) e a lista `normasOrganicas` com a Lei Orgânica e as Emendas promulgadas.
- `GET /api/mvp/prefeito` — autoridades e status da agenda.
- `GET /api/mvp/gastos` — resumo do mês, unidades (15) e comprovantes com unidade de origem (`unidadeId`, `unidadeName`).
- `GET /api/mvp/gastos-anuais` — totais anuais, diferenças e meses.
- `GET /api/mvp/licitacoes` — licitações e contratos.
- `GET /api/santarem/*` — proxy com cache para endpoints das APIs oficiais.

Respostas dos snapshots incluem `x-cache: HIT` e `x-cache-source: redis|postgres`.

## Limitações conhecidas

- O endpoint oficial de agenda do prefeito retorna 404 na API do Portal da Transparência. A página do Prefeito registra essa indisponibilidade e não exibe compromissos estimados.
- Os comprovantes são as ordens de pagamento em PDF localizadas nas cinco unidades com maior volume de pagamento do mês (até 8 empenhos por unidade, limite de 60 comprovantes). Nem todo empenho possui ordem de pagamento disponível na API; apenas os documentos existentes são exibidos.
- A aba de Leis Orgânicas combina as normas jurídicas do SAPL (tipos 3 — Lei Orgânica — e 4 — Emenda à Lei Orgânica) com os Projetos de Emenda à Lei Orgânica (PELO) de autoria de cada vereador. A Lei Orgânica de 1990 aparece compilada até a Emenda nº 33/2025; as autoriais de emendas antigas não estão associadas a parlamentares na API, por isso somente os PELO do mandato atual são atribuídos nominalmente.
- O ano corrente é marcado como parcial; as diferenças comparam os totais já publicados, sem projeção.
- O servidor local lê as variáveis de `.env.local`; o workflow do GitHub Actions usa apenas os secrets configurados no repositório.
