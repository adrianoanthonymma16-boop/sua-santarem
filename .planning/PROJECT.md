# Sua Santarém

## What This Is

Portal web de transparência legislativa de Santarém, com foco em dar ao cidadão acesso claro e rápido a dados públicos da Prefeitura, da Câmara, de gastos, da legislação e de informações institucionais. A interface é construída em Vite + React + TypeScript + Material UI, com identidade visual própria ("Sua Santarém — sua ferramenta de transparência legislativa") inspirada no portal oficial da prefeitura.

## Core Value

Permitir que qualquer cidadão encontre e compreenda dados públicos de Santarém (gastos, legislação, Prefeitura e Câmara) por meio de uma interface acessível, rápida e integrada ao backend real — sem dados inventados no frontend.

## Requirements

### Validated

- ✓ Header responsivo com identidade "Sua Santarém", brasão, título e slogan — existing
- ✓ Barra superior com links institucionais e controles de acessibilidade: alto contraste, A+/A-, modo escuro e atalho "Acessibilidade" — existing
- ✓ Navegação principal (Prefeitura, Câmara, Gastos, Transparência, Legislação, Sobre) com menu lateral em mobile — existing
- ✓ Barra de busca com seleção de portal ("Todos os portais", Prefeitura, Câmara, Gastos), campo de texto e botão "Pesquisar" — existing
- ✓ Base técnica Vite 8 + React 19 + TypeScript + MUI 9 + @mui/icons-material, com ESLint e build validados — existing

### Active

- [ ] **SEARCH-01**: Usuário consegue buscar por termo em todos os portais ou em um portal específico, com resultados vindos do backend
- [ ] **SEARCH-02**: Submissão da busca no header navega para uma página de resultados preservando o termo e o portal escolhido
- [ ] **NAV-01**: Cada item da navegação principal abre uma rota/página correspondente
- [ ] **DATA-01**: Frontend consome a API do backend para exibir dados reais de transparência, sem dados mockados ou hardcoded
- [ ] **DATA-02**: Consultas ao backend exibem estados de carregamento, vazio e erro tratados na interface
- [ ] **GASTOS-01**: Usuário visualiza gastos/despesas públicas obtidos do backend
- [ ] **CONTENT-01**: Páginas institucionais exibem conteúdo gerenciado pelo backend
- [ ] **A11Y-01**: Navegação por teclado com foco visível e semântica acessível em todo o header e páginas
- [ ] **RESP-01**: Header e páginas funcionam em mobile, tablet e desktop
- [ ] **TEST-01**: Testes automatizados cobrem lógica do frontend e fluxos críticos (TDD)

### Out of Scope

- Implementação do backend neste repositório — o backend será feito separadamente pelo usuário e integrado via API
- Dados fictícios, mockados ou hardcoded na interface — o usuário quer integração real com o backend; nada de números inventados
- Autenticação/login e painel administrativo — não fazem parte do escopo inicial
- Aplicativo mobile nativo — o foco é web responsiva

## Context

- Projeto existente (brownfield) com header redesenhado a partir de referência visual do portal `santarem.pa.gov.br`, adaptado para a identidade "Sua Santarém".
- O backend ainda será construído pelo usuário; o frontend deve se preparar para consumir uma API e nunca exibir métricas/dados inventados.
- Codebase map em `.planning/codebase/` gerado via `/gsd-map-codebase` (7 documentos).
- Repositório inicializado com Git; código atual commitado na branch `main`.
- Decisão explícita do usuário: remover "Mais pesquisados" e o card de indicadores fictícios do header.

## Constraints

- **Tech stack**: Vite 8 + React 19 + TypeScript + MUI 9 + @mui/icons-material — já instalado e validado no projeto.
- **Sem dados mockados**: nenhuma métrica, número ou conteúdo fictício no frontend — dados somente do backend real.
- **Backend separado**: integração via API a ser definida pelo usuário; frontend não implementa servidor.
- **Acessibilidade**: controles de alto contraste, modo escuro, ajuste de fonte e foco visível devem ser preservados.
- **Qualidade**: seguir regras globais do `AGENTS.md` (TypeScript, Reuse First, TDD, reviews antes de PR).

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Stack Vite + React + TypeScript + MUI 9 | Já existente no projeto e validado (build/lint) | ✓ Good |
| Identidade "Sua Santarém" em azul/amarelo com layout inspirado no portal municipal | Referência visual fornecida pelo usuário, adaptada à cara do projeto | ✓ Good |
| Não exibir dados hardcoded/mockados | Dados serão integrados ao backend real depois; evitar informação falsa | ✓ Good |
| Backend fora deste repositório | Usuário vai construir o backend separadamente | — Pending |
| Remover "Mais pesquisados" e card de indicadores do header | Solicitação explícita do usuário | ✓ Good |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd-complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-12-23 after initialization*
