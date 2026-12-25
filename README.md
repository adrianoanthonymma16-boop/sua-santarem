# Sua Santarém

Portal público de transparência de Santarém (PA) que reúne dados oficiais da Câmara Municipal (SAPL) e da Prefeitura (Portal da Transparência). O frontend exibe apenas dados reais obtidos das APIs públicas — nenhum valor é mockado ou preenchido manualmente.

## O que o portal oferece

- **Câmara / Vereadores**: grade paginada da legislatura atual com a foto oficial de cada vereador (campo `fotografia` do SAPL) e indicador de posição no ranking estimado; no perfil de cada vereador, abas de faltas justificadas, votações nominais, projetos apresentados (todos os tipos oficiais, exceto PELO) e leis orgânicas, com filtro por ano e mês (mês exibido apenas quando o registro tem data completa) e paginação em todas as listas. Totais de presenças, faltas justificadas, faltas injustificadas, votações e projetos são do mandato atual. Projetos com norma vinculada exibem selo de aprovação e link para a norma oficial. A aba de Leis Orgânicas reúne a Lei Orgânica municipal, as Emendas promulgadas (normas jurídicas do SAPL) e os PELO de autoria do vereador, com link para o PDF oficial e vínculo entre PELO e emenda quando aplicável.
- **Ranking estimado (página inicial)**: top 5 vereadores por pontuação estimada calculada a cada sincronização com dados do mandato atual — `0,2 × votações nominais + 0,7 × projetos apresentados não aprovados + 1,5 × projetos aprovados − 1 × faltas injustificadas − 0,01 × faltas justificadas`. A página inicial mostra os pesos e a metodologia; o perfil do vereador mostra a posição, a pontuação e a decomposição por métrica. É uma estimativa própria do portal, não uma nota oficial da Câmara.
- **Leis do Município**: dossiê das normas municipais cadastradas no SAPL (leis ordinárias e complementares, Lei Orgânica e emendas, decretos, resoluções, decretos legislativos e regimento interno) e dos projetos apresentados, com abas separadas. As leis vêm filtradas por padrão como vigentes, com filtros por tema, ano, tipo e situação, busca flexível por nome completo, número, sigla (ex.: `PLO 1615/2026`, `P.L.O. 1615/2026`, `1615/2026`, `Lei Ordinária nº 23.130/2026`, `LO 23130`) e links para os PDFs oficiais. A aba de projetos exibe a situação derivada dos dados do SAPL (transformado em norma, em tramitação ou fora de tramitação).
- **Prefeito e autoridades**: documentos oficiais da estrutura organizacional e status real da agenda do prefeito na API da Prefeitura.
- **Gastos**: estimativa anual (pago, empenhado, liquidado e dotação), diferença entre exercícios, comparação mês a mês, unidades orçamentárias paginadas e comprovantes de pagamento em PDF com busca e paginação.
- **Licitações e contratos**: processos licitatórios, anexos, contratos, valores, favorecidos e links para os PDFs oficiais, com busca e paginação.
- **Busca**: pesquisa nos dados oficiais carregados de vereadores, leis e normas, projetos apresentados, gastos, comprovantes, licitações e contratos, com filtro por portal (incluindo o portal **Leis**) e resultados paginados por grupo. A busca de leis aceita as mesmas variações de nome, número, sigla e formatação da página de Leis.
- **Acessibilidade**: diálogo com modo escuro, alto contraste, ajuste de tamanho de fonte e restauração de padrões, persistido em `localStorage` (`sua-santarem:preferencias`). O Mapa do Site abre um diálogo com todas as seções do portal.

## Arquitetura

- **Frontend**: Vite 8 + React 19 + TypeScript + Material UI 9, com roteamento por hash (`#/camara`, `#/leis`, `#/gastos`, etc.). Consome somente `/api/mvp/*`.
- **Backend**: funções serverless da Vercel em `api/` (`health`, `santarem` e `mvp`), com lógica compartilhada em `server/`.
- **Cache em duas camadas**: Redis (hot cache, chave `mvp:*` com TTL) com fallback para PostgreSQL/Neon (`api_cache`, JSONB). Se nenhum snapshot existir, a API responde `503 snapshot_not_ready` e o frontend informa que os dados ainda não foram sincronizados.
- **Sincronização**: `scripts/sync.ts` consulta as APIs oficiais, monta os snapshots e grava em PostgreSQL + Redis.
- **Banco**: Neon Postgres (tabela `api_cache` criada por `scripts/migrate.ts`).

## Limite de requisições aos provedores

As APIs da Prefeitura e do SAPL têm limite próximo de 60 requisições por minuto. O script de sincronização aplica uma fila serializada com janela deslizante de 60 segundos:

- Prefeitura: máximo **45 req/min**
- SAPL (Câmara): máximo **50 req/min**
- Retentativa única para falhas transitórias (rede, HTTP 5xx/429)

Além disso, o sync roda apenas no GitHub Actions (agendado semanalmente, às segundas-feiras às 06:17 UTC, ou por disparo manual) com `concurrency` para impedir execuções simultâneas. Não execute o sync local em paralelo com o workflow.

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
- **`.github/workflows/sync.yml`**: agendado semanalmente às segundas-feiras (`cron: 17 6 * * 1`, 06:17 UTC) e via `workflow_dispatch`; executa `db:migrate` e `sync` com `DATABASE_URL`/`REDIS_URL` injetados por secrets, `CACHE_TTL_SECONDS: '691200'` (8 dias, para o Redis manter os snapshots entre execuções semanais), timeout de 15 minutos, sem cache de dependências e sem execuções concorrentes.
- **Vercel**: integração com o repositório GitHub; cada push em `main` gera deploy de produção em `https://sua-santarem.vercel.app`.

## Endpoints

- `GET /api/health` — verifica conexão com o PostgreSQL.
- `GET /api/mvp/vereadores` — legislatura, total e dados por vereador no mandato atual (incluindo `foto`, presenças, faltas justificadas e injustificadas, votações, projetos com `norma` vinculada quando aprovados, PELO `leisOrganicas`, `metricas` e `posicaoRanking`), a lista `normasOrganicas` com a Lei Orgânica e as Emendas promulgadas, e o ranking estimado (`ranking` com todos os posicionados, `rankingPesos`, `rankingMetodologia` e `rankingAtualizadoEm`).
- `GET /api/mvp/prefeito` — autoridades e status da agenda.
- `GET /api/mvp/gastos` — resumo do mês, unidades (15) e comprovantes com unidade de origem (`unidadeId`, `unidadeName`).
- `GET /api/mvp/gastos-anuais` — totais anuais, diferenças e meses.
- `GET /api/mvp/licitacoes` — licitações e contratos.
- `GET /api/mvp/leis` — normas municipais do SAPL com tipo, número, ano, data, ementa, temas oficiais, texto integral, situação (`vigente`, `alterada` ou `revogada`) e normas revogadoras. Totais, temas e anos disponíveis para filtro.
- `GET /api/mvp/projetos` — matérias legislativas apresentadas (projetos de lei, resolução, decreto legislativo, emenda à Lei Orgânica, lei de terras etc.) com data, ementa, texto original, situação (`transformado`, `tramitando` ou `encerrado`), temas herdados da norma vinculada e resumo da norma quando transformado.
- `GET /api/santarem/*` — proxy com cache para endpoints das APIs oficiais.

Respostas dos snapshots incluem `x-cache: HIT` e `x-cache-source: redis|postgres`.

## Limitações conhecidas

- O endpoint oficial de agenda do prefeito retorna 404 na API do Portal da Transparência. A página do Prefeito registra essa indisponibilidade e não exibe compromissos estimados.
- Os comprovantes são as ordens de pagamento em PDF localizadas nas cinco unidades com maior volume de pagamento do mês (até 8 empenhos por unidade, limite de 60 comprovantes). Nem todo empenho possui ordem de pagamento disponível na API; apenas os documentos existentes são exibidos.
- A aba de Leis Orgânicas combina as normas jurídicas do SAPL (tipos 3 — Lei Orgânica — e 4 — Emenda à Lei Orgânica) com os Projetos de Emenda à Lei Orgânica (PELO) de autoria de cada vereador. A Lei Orgânica de 1990 aparece compilada até a Emenda nº 33/2025; as autoriais de emendas antigas não estão associadas a parlamentares na API, por isso somente os PELO do mandato atual são atribuídos nominalmente.
- O dossiê de Leis do Município reúne 6.306 normas municipais (tipos 1, 2, 3, 4, 6, 11, 12, 13 e 14 do SAPL), excluindo a Lei do Estado do Pará, erratas e tipos sem registros. A situação é derivada das relações oficiais `norma/normarelacionada`: revogação, suspensão ou inconstitucionalidade integral marcam a norma como revogada; relações de alteração marcam como alterada; as demais aparecem como vigentes. O SAPL pode não registrar todas as revogações. Os temas usam a taxonomia oficial `norma/assuntonorma`; normas sem assunto aparecem como “Sem tema informado”.
- Os projetos apresentados (4.402 matérias dos tipos 1, 2, 5, 6, 13, 14, 16 e 22) têm situação derivada dos campos oficiais: norma vinculada via `materia` → “Transformado em norma”; `em_tramitacao` verdadeiro → “Em tramitação”; caso contrário → “Fora de tramitação” (sem norma vinculada no SAPL). O campo `resultado` do SAPL está vazio para todos os projetos e as matérias não possuem relação oficial útil de temas; por isso os temas vêm dos assuntos da norma vinculada, quando houver. As tramitações detalhadas por projeto não são carregadas para manter a sincronização dentro do limite de requisições e do timeout do workflow.
- O ranking de vereadores é uma estimativa própria do portal, não uma nota oficial da Câmara Municipal. A fórmula usa pesos `faltaInjustificada: -1`, `faltaJustificada: -0.01`, `projetoApresentado: 0.7`, `projetoAprovado: 1.5` e `votacao: 0.2`, com o projeto aprovado valendo 1,5 no lugar de 0,7 (sem dupla contagem). São considerados apenas registros do mandato atual no SAPL: faltas justificadas = justificativas de ausência protocoladas (`justificativaausencia`, que podem ter mais de um registro para o mesmo dia em sessões distintas, contadas todas); faltas injustificadas = sessões ordinárias do mandato com registro de presença na Câmara (`sessaoplenariapresenca`) nas quais o vereador não tem registro de presença nem justificativa protocolada (`justificativaausencia.sessao_plenaria`), desconsiderando sessões sem nenhum registro de presença entre os vereadores atuais para não cobrar dados ausentes no SAPL; votações = registros de voto nominal (`votoparlamentar`, incluindo Sim, Não e Não Votou); projetos apresentados = matérias de autoria do vereador nos tipos oficiais de projeto (1, 2, 5, 6, 13, 14, 16 e 22), incluindo PELO; projetos aprovados = projetos com norma vinculada em `LeisContext.normaByMateria`, pois o campo `resultado` do SAPL está vazio. Desempates: pontuação, projetos aprovados, projetos apresentados, votações, menos faltas injustificadas, menos faltas justificadas e nome (pt-BR). O ranking é recalculado a cada sincronização semanal; outras métricas não disponíveis no SAPL não entram na estimativa.
- Os dois snapshots de leis são endpoints separados (`/api/mvp/leis` e `/api/mvp/projetos`) para ficarem abaixo do limite de payload de resposta da Vercel; o portal de busca só carrega esses snapshots quando o portal “Leis” ou “Todos os portais” está selecionado.
- O ano corrente é marcado como parcial; as diferenças comparam os totais já publicados, sem projeção.
- O servidor local lê as variáveis de `.env.local`; o workflow do GitHub Actions usa apenas os secrets configurados no repositório.
