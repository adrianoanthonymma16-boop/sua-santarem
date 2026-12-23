# Roadmap: Sua Santarém

## Overview

O portal parte de um header já construído, porém sem navegação funcional e sem dados. O roadmap entrega, em fatias verticais de MVP, primeiro a fundação navegável (rotas reais, responsividade, acessibilidade por teclado e base de testes automatizados); depois a integração real com o backend pela página de Gastos; em seguida a busca integrada ao backend; e por fim as páginas institucionais dinâmicas. Todo o frontend consome a API de um backend construído separadamente pelo usuário — nenhum dado mockado ou hardcoded é exibido na interface.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [ ] **Phase 1: Navegação e fundação acessível** - Rotas reais para os seis itens de navegação, responsividade, acessibilidade por teclado e base de testes automatizados
- [ ] **Phase 2: Gastos públicos via API** - Camada de API reutilizável sem dados mockados e página de Gastos com estados de carregamento, vazio e erro
- [ ] **Phase 3: Busca integrada ao backend** - Busca no header navega para página de resultados preservando termo e portal, com resultados reais do backend
- [ ] **Phase 4: Conteúdo institucional via backend** - Páginas Prefeitura, Câmara, Transparência, Legislação e Sobre exibem conteúdo gerenciado pelo backend

## Phase Details

### Phase 1: Navegação e fundação acessível
**Goal**: O cidadão navega pelo portal em rotas reais e responsivas, com header e páginas operáveis por teclado, sustentados por uma base de testes automatizados (Vitest + Testing Library).
**Mode:** mvp
**Depends on**: Nothing (first phase)
**Requirements**: NAV-01, RESP-01, A11Y-01, TEST-01
**Success Criteria** (what must be TRUE):
  1. Cada item da navegação principal no desktop e no drawer mobile (Prefeitura, Câmara, Gastos, Transparência, Legislação, Sobre) abre uma rota própria (`/prefeitura`, `/camara`, `/gastos`, `/transparencia`, `/legislacao`, `/sobre`) que renderiza a página correspondente com título, landmark `main` e indicação de item ativo (`aria-current`).
  2. A marca, os links institucionais e os itens de navegação usam navegação client-side (sem reload total); as preferências de acessibilidade (modo escuro, alto contraste, A+/A-) permanecem aplicadas ao trocar de rota; rota desconhecida exibe página 404 compreensível com link para a home.
  3. Header e páginas funcionam em mobile, tablet e desktop sem overflow horizontal nem sobreposição, com o menu mobile acessível pelo botão de menu e fechando corretamente.
  4. Todo o header (barra superior, marca, navegação, busca, drawer) e as páginas podem ser percorridos apenas com teclado, com foco visível, ordem lógica, contraste legível nos modos claro/escuro/alto contraste e landmarks/rótulos ARIA corretos (o drawer prende o foco enquanto aberto e o devolve ao fechar).
  5. A suíte automatizada (`npm test`, Vitest + Testing Library) cobre a lógica do header e o fluxo de navegação entre rotas, falhando se um comportamento crítico regredir; cada fase seguinte estende a suíte para os fluxos que entrega.
**Plans**: TBD
**UI hint**: yes

### Phase 2: Gastos públicos via API
**Goal**: O cidadão consulta gastos públicos reais de Santarém carregados do backend em uma página de Gastos com carregamento, vazio e erro tratados, apoiada em uma camada de API reutilizável e sem dados mockados.
**Mode:** mvp
**Depends on**: Phase 1
**Requirements**: DATA-01, DATA-02, GASTOS-01
**Success Criteria** (what must be TRUE):
  1. A página de Gastos consulta a API do backend real (base URL configurável por variável de ambiente, ex.: `VITE_API_URL`) e exibe os registros de despesas retornados; nenhum valor, registro ou métrica é mockado ou hardcoded no frontend.
  2. Enquanto a consulta está em andamento a página exibe indicador de carregamento; sem registros exibe estado vazio claro; em falha da API exibe estado de erro compreensível com ação de tentar novamente.
  3. O cliente HTTP tipado e os hooks de consulta ficam em módulo reutilizável (ex.: `src/api` ou `src/backend`), com tratamento de erro centralizado e mensagens sem detalhes técnicos crus, prontos para reuso pela busca e pelas páginas institucionais.
  4. A página de Gastos é responsiva (mobile/tablet/desktop), acessível por teclado e leitores de tela (tabela/lista com cabeçalhos semânticos) e a suíte automatizada cobre os estados de carregamento, vazio, erro e sucesso — com respostas controladas apenas nos testes, nunca na aplicação.
**Plans**: TBD
**UI hint**: yes

### Phase 3: Busca integrada ao backend
**Goal**: O cidadão busca por termo em todos os portais ou em um portal específico a partir do header e vê resultados reais do backend em uma página própria que preserva termo e portal.
**Mode:** mvp
**Depends on**: Phase 2
**Requirements**: SEARCH-01, SEARCH-02
**Success Criteria** (what must be TRUE):
  1. Submeter a busca no header (termo + portal "Todos os portais", Prefeitura, Câmara ou Gastos) navega para a página de resultados com URL que preserva o termo e o portal escolhidos (ex.: `/busca?q=...&portal=...`), reproduzível ao recarregar a página ou abrir o link diretamente.
  2. A página de resultados consulta o backend com o termo e o portal selecionados e exibe resultados reais (nunca mockados), identificando o portal de origem quando a busca é em todos os portais e sem exibir resultados para termo vazio.
  3. A página de resultados trata carregamento, vazio ("nenhum resultado") e erro com ação de tentar novamente, mantendo o formulário de busca visível com o termo e o portal atuais para refinar a consulta.
  4. A busca é operável por teclado (submissão com Enter, rótulos acessíveis, foco gerenciado ao carregar resultados), responsiva em mobile/tablet/desktop, e testes automatizados cobrem a navegação header → resultados preservando termo/portal e os estados da consulta.
**Plans**: TBD
**UI hint**: yes

### Phase 4: Conteúdo institucional via backend
**Goal**: O cidadão acessa o conteúdo institucional de Prefeitura, Câmara, Transparência, Legislação e Sobre gerenciado pelo backend, com carregamento, vazio e erro tratados.
**Mode:** mvp
**Depends on**: Phase 2
**Requirements**: CONTENT-01
**Success Criteria** (what must be TRUE):
  1. Cada página institucional (Prefeitura, Câmara, Transparência, Legislação, Sobre) carrega do backend o conteúdo correspondente e o exibe (título, seções/conteúdo) sem conteúdo hardcoded, mantendo a rota definida na navegação.
  2. Cada página trata carregamento, conteúdo vazio e erro de API com mensagens claras e ação de tentar novamente, de forma consistente com os demais estados do portal.
  3. O conteúdo vindo do backend é renderizado com segurança (sem `dangerouslySetInnerHTML` com HTML não sanitizado) e com estrutura semântica acessível (headings hierárquicos, landmarks, links descritivos), responsiva em mobile/tablet/desktop.
  4. Testes automatizados cobrem a renderização do conteúdo e os estados de carregamento, vazio e erro das páginas institucionais, e a navegação entre as cinco páginas mantém o item ativo no header.
**Plans**: TBD
**UI hint**: yes

## Progress

**Execution Order:**
Phases execute in numeric order: 1 → 2 → 3 → 4

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Navegação e fundação acessível | 0/TBD | Not started | - |
| 2. Gastos públicos via API | 0/TBD | Not started | - |
| 3. Busca integrada ao backend | 0/TBD | Not started | - |
| 4. Conteúdo institucional via backend | 0/TBD | Not started | - |
