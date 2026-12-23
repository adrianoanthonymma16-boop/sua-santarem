# Requirements: Sua Santarém

**Defined:** 2026-12-23
**Core Value:** Permitir que qualquer cidadão encontre e compreenda dados públicos de Santarém por meio de uma interface acessível, rápida e integrada ao backend real — sem dados inventados no frontend.

## v1 Requirements

Requirements for initial release. Each maps to roadmap phases.

### Search

- [ ] **SEARCH-01**: Usuário consegue buscar por termo em todos os portais ou em um portal específico, com resultados vindos do backend
- [ ] **SEARCH-02**: Submissão da busca no header navega para uma página de resultados preservando o termo e o portal escolhido

### Navigation

- [ ] **NAV-01**: Cada item da navegação principal (Prefeitura, Câmara, Gastos, Transparência, Legislação, Sobre) abre uma rota/página correspondente

### Data Integration

- [ ] **DATA-01**: Frontend consome a API do backend para exibir dados reais de transparência, sem dados mockados ou hardcoded
- [ ] **DATA-02**: Consultas ao backend exibem estados de carregamento, vazio e erro tratados na interface

### Transparency Data

- [ ] **GASTOS-01**: Usuário visualiza gastos/despesas públicas obtidos do backend
- [ ] **CONTENT-01**: Páginas institucionais exibem conteúdo gerenciado pelo backend

### Accessibility & Responsiveness

- [ ] **A11Y-01**: Navegação por teclado com foco visível e semântica acessível em todo o header e páginas
- [ ] **RESP-01**: Header e páginas funcionam em mobile, tablet e desktop

### Quality

- [ ] **TEST-01**: Testes automatizados cobrem lógica do frontend e fluxos críticos (TDD)

## v2 Requirements

Deferred to future release. Tracked but not in current roadmap.

### Data Visualization

- **CHART-01**: Usuário visualiza séries de gastos em gráficos acessíveis com equivalente textual
- **CHART-02**: Usuário compara gastos entre exercícios ou órgãos

### Advanced Search

- **SEARCH-03**: Usuário filtra resultados por período, órgão e categoria
- **SEARCH-04**: Usuário salva buscas favoritas

## Out of Scope

Explicitly excluded. Documented to prevent scope creep.

| Feature | Reason |
|---------|--------|
| Backend/API server neste repositório | Será construído separadamente pelo usuário e integrado depois |
| Dados mockados ou hardcoded no frontend | Evitar informação fictícia; integração somente com backend real |
| Autenticação, login e painel administrativo | Fora do escopo inicial do portal público |
| Aplicativo mobile nativo | Web responsiva é suficiente para o objetivo |
| Card de indicadores e "Mais pesquisados" no header | Removidos explicitamente pelo usuário por conterem dados inventados |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| SEARCH-01 | Phase 3 | Pending |
| SEARCH-02 | Phase 3 | Pending |
| NAV-01 | Phase 1 | Pending |
| DATA-01 | Phase 2 | Pending |
| DATA-02 | Phase 2 | Pending |
| GASTOS-01 | Phase 2 | Pending |
| CONTENT-01 | Phase 4 | Pending |
| A11Y-01 | Phase 1 | Pending |
| RESP-01 | Phase 1 | Pending |
| TEST-01 | Phase 1 | Pending |

**Coverage:**
- v1 requirements: 10 total
- Mapped to phases: 10
- Unmapped: 0 ✓

---
*Requirements defined: 2026-12-23*
*Last updated: 2026-12-23 after roadmap creation*
