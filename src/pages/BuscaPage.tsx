import { useMemo } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import {
  EmptyState,
  ErrorState,
  ExternalLink,
  LoadingState,
  PageContainer,
  PageHeader,
  Pill,
  Surface,
} from '../components/Page';
import { PaginationControls } from '../components/PaginationControls';
import {
  formatBRL,
  formatCompactBRL,
  formatNumber,
  formatPercent,
  normalizeText,
} from '../lib/format';
import {
  buildNormaHaystack,
  buildProjetoHaystack,
  formatNormaTitulo,
  formatProjetoTitle,
  matchesLeiTokens,
  situacaoProjetoLabel,
  statusNormaLabel,
  tokenizeLeiQuery,
} from '../lib/leis';
import { useMvp } from '../lib/mvp';
import { usePagination } from '../lib/pagination';
import { buildLeisPath, buildSearchPath } from '../lib/router';

type SearchResult = {
  key: string;
  group: string;
  title: string;
  description: string;
  href?: string;
  externalUrl?: string;
  tag?: string;
};

const PORTAL_LABELS: Record<string, string> = {
  todos: 'Todos os portais',
  prefeitura: 'Prefeitura',
  camara: 'Câmara',
  gastos: 'Gastos',
  leis: 'Leis',
};

const PORTAL_KEYS = ['todos', 'prefeitura', 'camara', 'gastos', 'leis'] as const;

function excerpt(value: string, max = 180): string {
  const clean = value.replace(/\s+/g, ' ').trim();
  return clean.length > max ? `${clean.slice(0, max).trimEnd()}…` : clean;
}

function ResultGroup({
  group,
  items,
  resetKey,
}: {
  group: string;
  items: SearchResult[];
  resetKey: string;
}) {
  const pagination = usePagination(items, 6, resetKey);

  return (
    <Surface component="section" aria-label={group}>
      <Typography component="h2" sx={{ m: 0, mb: 1.5, fontSize: '1.2rem', fontWeight: 800 }}>
        {group}
        <Typography component="span" sx={{ ml: 1, color: 'var(--surface-muted)', fontSize: '0.86rem', fontWeight: 600 }}>
          ({formatNumber(items.length)})
        </Typography>
      </Typography>
      <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0, display: 'grid', gap: 1.5 }}>
        {pagination.pageItems.map((item) => {
          const title = (
            <Typography component="span" sx={{ fontSize: '0.98rem', fontWeight: 800 }}>
              {item.title}
            </Typography>
          );
          return (
            <Box
              component="li"
              key={item.key}
              sx={{
                border: '1px solid var(--surface-border)',
                borderRadius: 2,
                p: 1.75,
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', mb: 0.5 }}>
                {item.href ? (
                  <Box
                    component="a"
                    href={item.href}
                    sx={{ color: 'inherit', textDecoration: 'underline', textUnderlineOffset: '3px' }}
                  >
                    {title}
                  </Box>
                ) : item.externalUrl ? (
                  <ExternalLink href={item.externalUrl}>{item.title}</ExternalLink>
                ) : (
                  title
                )}
                {item.tag && <Pill>{item.tag}</Pill>}
              </Box>
              <Typography component="p" sx={{ m: 0, color: 'var(--surface-muted)', fontSize: '0.88rem', lineHeight: 1.55 }}>
                {item.description}
              </Typography>
              <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', mt: 1 }}>
                {item.href && item.externalUrl && (
                  <ExternalLink href={item.externalUrl}>Abrir documento oficial</ExternalLink>
                )}
                {item.href && (
                  <Box
                    component="a"
                    href={item.href}
                    sx={{ color: 'var(--brand-blue, #0b5597)', fontWeight: 700, fontSize: '0.88rem' }}
                  >
                    Ver detalhes
                  </Box>
                )}
              </Box>
            </Box>
          );
        })}
      </Box>
      <PaginationControls
        page={pagination.page}
        pageCount={pagination.pageCount}
        total={pagination.total}
        start={pagination.start}
        end={pagination.end}
        onPageChange={pagination.setPage}
        itemLabel="resultados"
        ariaLabel={`Paginação de ${group}`}
      />
    </Surface>
  );
}

type PortalShortcut = {
  key: string;
  title: string;
  description: string;
  href: string;
};

function BuscaPage({ query, portal }: { query: string; portal: string }) {
  const activePortal = PORTAL_LABELS[portal] ? portal : 'todos';
  const includeCamara = activePortal === 'todos' || activePortal === 'camara';
  const includePrefeito = activePortal === 'todos' || activePortal === 'prefeitura';
  const includeGastos =
    activePortal === 'todos' || activePortal === 'prefeitura' || activePortal === 'gastos';
  const includeLicitacoes =
    activePortal === 'todos' || activePortal === 'prefeitura' || activePortal === 'gastos';
  const includeLeis = activePortal === 'todos' || activePortal === 'leis';

  const { state: vereadoresState, retry: retryVereadores } = useMvp('vereadores');
  const { state: prefeitoState, retry: retryPrefeito } = useMvp('prefeito');
  const { state: anuaisState, retry: retryAnuais } = useMvp('gastos-anuais');
  const { state: gastosState, retry: retryGastos } = useMvp('gastos');
  const { state: licitacoesState, retry: retryLicitacoes } = useMvp('licitacoes');
  const { state: leisState, retry: retryLeis } = useMvp('leis', {
    enabled: includeLeis,
  });
  const { state: projetosState, retry: retryProjetos } = useMvp('projetos', {
    enabled: includeLeis,
  });

  const leiIndex = useMemo(() => {
    if (leisState.status !== 'success') return [];
    return leisState.data.normas.map((norma) => ({
      norma,
      haystack: buildNormaHaystack(norma),
    }));
  }, [leisState]);

  const projetoIndex = useMemo(() => {
    if (projetosState.status !== 'success') return [];
    return projetosState.data.projetos.map((projeto) => ({
      projeto,
      haystack: buildProjetoHaystack(projeto),
    }));
  }, [projetosState]);

  const relevantStates = [
    ...(includeCamara ? [vereadoresState] : []),
    ...(includePrefeito ? [prefeitoState] : []),
    ...(includeGastos ? [anuaisState, gastosState] : []),
    ...(includeLicitacoes ? [licitacoesState] : []),
    ...(includeLeis ? [leisState, projetosState] : []),
  ];

  const loading = relevantStates.some((state) => state.status === 'loading');
  const failed = relevantStates.find((state) => state.status === 'error');

  const retryAll = () => {
    if (includeCamara && vereadoresState.status === 'error') retryVereadores();
    if (includePrefeito && prefeitoState.status === 'error') retryPrefeito();
    if (includeGastos && anuaisState.status === 'error') retryAnuais();
    if (includeGastos && gastosState.status === 'error') retryGastos();
    if (includeLicitacoes && licitacoesState.status === 'error') retryLicitacoes();
    if (includeLeis && leisState.status === 'error') retryLeis();
    if (includeLeis && projetosState.status === 'error') retryProjetos();
  };

  const normalizedQuery = normalizeText(query);
  const results: SearchResult[] = [];
  const matches = (...values: Array<string | number | null | undefined>) =>
    normalizedQuery.length > 0 &&
    normalizeText(values.filter(Boolean).join(' ')).includes(normalizedQuery);

  if (normalizedQuery) {
    if (includeCamara && vereadoresState.status === 'success') {
      for (const vereador of vereadoresState.data.vereadores) {
        if (
          matches(
            vereador.nome,
            vereador.nomeCompleto,
            vereador.email,
            vereador.profissao,
            'vereador',
          )
        ) {
          results.push({
            key: `vereador-${vereador.id}`,
            group: 'Vereadores',
            title: vereador.nome,
            description: `${formatNumber(vereador.projetosTotal)} projetos de lei • ${formatNumber(vereador.votosTotal)} votações • ${formatNumber(vereador.metricas?.faltasJustificadas ?? vereador.ausenciasTotal)} faltas justificadas`,
            href: `#/camara/${vereador.id}`,
            tag: 'Câmara',
          });
        }
        for (const project of [...vereador.projetos, ...(vereador.leisOrganicas ?? [])]) {
          if (
            matches(
              project.tipo,
              project.numero,
              project.ano,
              project.ementa,
              vereador.nome,
            )
          ) {
            results.push({
              key: `projeto-${vereador.id}-${project.id}`,
              group: 'Projetos de lei',
              title: `${project.tipo} nº ${project.numero}/${project.ano}`,
              description: `${vereador.nome} — ${excerpt(project.ementa, 200)}`,
              href: `#/camara/${vereador.id}`,
              tag: 'Câmara',
            });
          }
        }
      }
      for (const norma of vereadoresState.data.normasOrganicas ?? []) {
        if (
          matches(
            norma.tipo,
            norma.numero,
            norma.ano,
            norma.ementa,
            'lei orgânica',
            'emenda',
          )
        ) {
          results.push({
            key: `norma-organica-${norma.id}`,
            group: 'Leis Orgânicas e Emendas',
            title: `${norma.tipo} nº ${norma.numero}/${norma.ano}`,
            description: excerpt(norma.ementa, 200) || 'Ementa não informada pela Câmara.',
            href: '#/camara',
            externalUrl: norma.textoIntegral || undefined,
            tag: 'Câmara',
          });
        }
      }
    }

    if (includePrefeito && prefeitoState.status === 'success') {
      for (const document of prefeitoState.data.autoridades) {
        if (matches(document.title, document.description, document.publicationAt, 'prefeito', 'autoridades')) {
          results.push({
            key: `autoridade-${document.url}`,
            group: 'Prefeito e autoridades',
            title: document.title,
            description: `${document.description} • publicado em ${document.publicationAt}`,
            externalUrl: document.url,
            tag: 'Prefeitura',
          });
        }
      }
      if (matches('agenda prefeito', prefeitoState.data.agendaDisponivel ? 'disponível' : 'indisponível')) {
        results.push({
          key: 'agenda-prefeito',
          group: 'Prefeito e autoridades',
          title: 'Agenda do prefeito',
          description: prefeitoState.data.agendaObservacao,
          href: '#/prefeito',
          tag: 'Prefeitura',
        });
      }
    }

    if (includeGastos && anuaisState.status === 'success') {
      for (const year of anuaisState.data.anos) {
        if (
          matches(
            year.year,
            'gastos',
            'gasto',
            'estimativa',
            'diferença',
            'pagamento',
            year.partial ? 'parcial' : 'encerrado',
          )
        ) {
          results.push({
            key: `ano-${year.year}`,
            group: 'Gastos anuais',
            title: `Gastos pagos em ${year.year}`,
            description: `${formatBRL(year.paid)}${
              year.diffPaid !== null
                ? ` • diferença de ${formatBRL(year.diffPaid)} (${formatPercent(year.diffPercent)})`
                : ''
            }${year.partial ? ' • ano parcial' : ''}`,
            href: '#/gastos',
            tag: 'Gastos',
          });
        }
      }
    }

    if (includeGastos && gastosState.status === 'success') {
      for (const unit of gastosState.data.unidades) {
        if (matches(unit.name, 'unidade', 'gasto', 'pagamento')) {
          results.push({
            key: `unidade-${unit.id}`,
            group: 'Unidades orçamentárias',
            title: unit.name,
            description: `Pago em ${gastosState.data.mes}/${gastosState.data.ano}: ${formatBRL(unit.paid)}`,
            href: '#/gastos',
            tag: 'Gastos',
          });
        }
      }
      for (const [index, item] of gastosState.data.comprovantes.entries()) {
        if (
          matches(
            item.numeroEmpenho,
            item.empenhoId,
            item.favorecido,
            item.fornecedorPagamento,
            item.natureza,
            item.unidadeName,
            'comprovante',
            'pagamento',
          )
        ) {
          results.push({
            key: `comprovante-${item.empenhoId}-${index}`,
            group: 'Comprovantes de pagamento',
            title: `Comprovante do empenho nº ${item.numeroEmpenho || item.empenhoId}`,
            description: `${item.unidadeName ? `${item.unidadeName} • ` : ''}${item.fornecedorPagamento || item.favorecido} • ${formatBRL(item.valorPagamento || item.valorPago)}`,
            href: '#/gastos',
            externalUrl: item.comprovanteUrl || undefined,
            tag: 'Gastos',
          });
        }
      }
    }

    if (includeLicitacoes && licitacoesState.status === 'success') {
      for (const item of licitacoesState.data.licitacoes) {
        if (
          matches(
            item.numero,
            item.titulo,
            item.objeto,
            item.categoria,
            item.status,
            item.local,
            'licitação',
          )
        ) {
          results.push({
            key: `licitacao-${item.id}`,
            group: 'Licitações',
            title: item.titulo || `${item.categoria} nº ${item.numero}`,
            description: excerpt(item.objeto || item.local, 200),
            href: '#/licitacoes',
            tag: 'Licitações',
          });
        }
      }
      for (const item of licitacoesState.data.contratos) {
        if (
          matches(
            item.numero,
            item.favorecido,
            item.cpfCnpj,
            item.licitacao,
            item.descricao,
            'contrato',
          )
        ) {
          results.push({
            key: `contrato-${item.id}`,
            group: 'Contratos',
            title: item.numero,
            description: `${item.favorecido} • ${formatBRL(item.valor)}`,
            href: '#/licitacoes',
            externalUrl: item.url || undefined,
            tag: 'Contratos',
          });
        }
      }
    }

    if (includeLeis && normalizedQuery) {
      const tokens = tokenizeLeiQuery(query);
      if (leisState.status === 'success') {
        for (const { norma, haystack } of leiIndex) {
          if (!matchesLeiTokens(haystack, tokens)) continue;
          results.push({
            key: `lei-${norma.id}`,
            group: 'Leis e normas',
            title: formatNormaTitulo(norma),
            description: `${statusNormaLabel(norma.status)} • ${
              norma.temas.length > 0 ? norma.temas.join(', ') : 'Sem tema informado'
            } • ${excerpt(norma.ementa, 180) || 'Ementa não informada no SAPL.'}`,
            href: `#${buildLeisPath(formatNormaTitulo(norma), 'normas', norma.id)}`,
            externalUrl: norma.textoIntegral || undefined,
            tag: 'Leis',
          });
        }
      }
      if (projetosState.status === 'success') {
        for (const { projeto, haystack } of projetoIndex) {
          if (!matchesLeiTokens(haystack, tokens)) continue;
          results.push({
            key: `projeto-lei-${projeto.id}`,
            group: 'Projetos apresentados',
            title: formatProjetoTitle(projeto),
            description: `${situacaoProjetoLabel(projeto.situacao)}${
              projeto.norma ? ` (${projeto.norma.titulo})` : ''
            } • ${excerpt(projeto.ementa, 180) || 'Ementa não informada no SAPL.'}`,
            href: `#${buildLeisPath(formatProjetoTitle(projeto), 'projetos', projeto.id)}`,
            externalUrl: projeto.textoOriginal || undefined,
            tag: 'Leis',
          });
        }
      }
    }
  }

  const grouped = new Map<string, SearchResult[]>();
  for (const result of results) {
    const list = grouped.get(result.group) ?? [];
    list.push(result);
    grouped.set(result.group, list);
  }

  const shortcuts: PortalShortcut[] = [];
  if (includeCamara && vereadoresState.status === 'success') {
    const data = vereadoresState.data;
    const projetos = data.vereadores.reduce((sum, item) => sum + item.projetosTotal, 0);
    const votos = data.vereadores.reduce((sum, item) => sum + item.votosTotal, 0);
    const normas = data.normasOrganicas?.length ?? 0;
    shortcuts.push({
      key: 'camara',
      title: 'Câmara Municipal e vereadores',
      description: `${formatNumber(data.total)} vereadores • ${formatNumber(projetos)} projetos de lei • ${formatNumber(votos)} votos registrados${normas ? ` • ${formatNumber(normas)} normas orgânicas` : ''}.`,
      href: '#/camara',
    });
  }
  if (includePrefeito && prefeitoState.status === 'success') {
    const data = prefeitoState.data;
    shortcuts.push({
      key: 'prefeito',
      title: 'Prefeito e autoridades',
      description: `${formatNumber(data.autoridades.length)} documento(s) de autoridades. Agenda: ${data.agendaDisponivel ? 'disponível' : 'indisponível na API oficial'}.`,
      href: '#/prefeito',
    });
  }
  if (includeGastos && anuaisState.status === 'success') {
    const years = [...anuaisState.data.anos].sort((a, b) => a.year - b.year);
    const latest = years.at(-1);
    const previous = years.at(-2);
    shortcuts.push({
      key: 'gastos-anuais',
      title: 'Gastos anuais e diferença entre exercícios',
      description: latest
        ? `Pago em ${latest.year}: ${formatCompactBRL(latest.paid)}${
            previous
              ? ` • variação de ${latest.diffPercent === null ? '—' : formatPercent(latest.diffPercent)} frente a ${previous.year}`
              : ''
          }.`
        : 'Estimativa anual de gastos.',
      href: '#/gastos',
    });
  }
  if (includeGastos && gastosState.status === 'success') {
    const data = gastosState.data;
    shortcuts.push({
      key: 'gastos-mes',
      title: `Gastos de ${data.mes}/${data.ano} e comprovantes`,
      description: `${formatBRL(data.meta.paid)} pagos • ${formatNumber(data.comprovantes.length)} comprovantes em PDF localizados.`,
      href: '#/gastos',
    });
  }
  if (includeLicitacoes && licitacoesState.status === 'success') {
    const data = licitacoesState.data;
    shortcuts.push({
      key: 'licitacoes',
      title: 'Licitações e contratos',
      description: `${formatNumber(data.licitacoes.length)} licitações e ${formatNumber(data.contratos.length)} contratos publicados.`,
      href: '#/licitacoes',
    });
  }
  if (includeLeis && leisState.status === 'success') {
    const data = leisState.data;
    shortcuts.push({
      key: 'leis',
      title: 'Leis do Município',
      description: `${formatNumber(data.totalNormas)} leis e normas cadastradas • ${formatNumber(data.totalVigentes)} vigentes • ${formatNumber(data.totalAlteradas)} alteradas • ${formatNumber(data.totalRevogadas)} revogadas.`,
      href: '#/leis',
    });
  }
  if (includeLeis && projetosState.status === 'success') {
    const data = projetosState.data;
    shortcuts.push({
      key: 'projetos-apresentados',
      title: 'Projetos apresentados',
      description: `${formatNumber(data.total)} projetos • ${formatNumber(data.totalTransformados)} transformados em norma • ${formatNumber(data.totalEmTramitacao)} em tramitação.`,
      href: '#/leis?tab=projetos',
    });
  }

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Busca no portal"
        title={query ? `Resultados para “${query}”` : 'Pesquisar nos dados públicos'}
        description={`Portal selecionado: ${PORTAL_LABELS[activePortal]}. A busca consulta os dados oficiais já sincronizados da Câmara, da Prefeitura e das leis municipais.`}
      />

      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 3 }}>
        {PORTAL_KEYS.map((key) => {
          const active = key === activePortal;
          return (
            <Button
              key={key}
              component="a"
              href={`#${buildSearchPath(query, key)}`}
              variant={active ? 'contained' : 'outlined'}
              size="small"
              aria-current={active ? 'true' : undefined}
              sx={{
                textTransform: 'none',
                fontWeight: 700,
                ...(active
                  ? {
                      bgcolor: 'var(--brand-blue, #0b5597)',
                      '&:hover': { bgcolor: 'var(--brand-blue-strong, #073c6d)' },
                    }
                  : { borderColor: 'var(--surface-border)' }),
              }}
            >
              {PORTAL_LABELS[key]}
            </Button>
          );
        })}
      </Box>

      {normalizedQuery && loading && <LoadingState label="Consultando dados oficiais…" />}
      {normalizedQuery && !loading && failed && (
        <ErrorState message={failed.message} onRetry={retryAll} />
      )}

      {normalizedQuery && !loading && !failed && results.length === 0 && (
        <EmptyState>
          Nenhum resultado encontrado para “{query}” em{' '}
          {PORTAL_LABELS[activePortal]}. Tente outro termo ou selecione “Todos os
          portais”.
        </EmptyState>
      )}

      {normalizedQuery && !loading && !failed && results.length > 0 && (
        <>
          <Typography component="p" sx={{ m: 0, mb: 2.5, color: 'var(--surface-muted)', fontSize: '0.9rem' }}>
            {formatNumber(results.length)} resultado(s) encontrado(s) nos dados disponíveis.
          </Typography>
          <Box sx={{ display: 'grid', gap: 2.5 }}>
            {Array.from(grouped.entries()).map(([group, items]) => (
              <ResultGroup
                key={group}
                group={group}
                items={items}
                resetKey={`${normalizedQuery}|${activePortal}|${group}`}
              />
            ))}
          </Box>
        </>
      )}

      {!normalizedQuery && (
        <>
          {loading && <LoadingState label="Carregando atalhos do portal…" />}
          {!loading && failed && (
            <ErrorState message={failed.message} onRetry={retryAll} />
          )}
          {!loading && !failed && (
            <>
              <Surface component="section" sx={{ mb: 2.5 }}>
                <Typography component="h2" sx={{ m: 0, mb: 1, fontSize: '1.2rem', fontWeight: 800 }}>
                  O que você pode consultar
                </Typography>
                <Typography component="p" sx={{ m: 0, color: 'var(--surface-muted)', fontSize: '0.9rem', lineHeight: 1.6 }}>
                  Selecione uma seção ou digite um termo na barra de busca do topo
                  para procurar por vereadores, leis e projetos de lei, gastos,
                  comprovantes, licitações ou contratos.
                </Typography>
              </Surface>
              <Box
                sx={{
                  display: 'grid',
                  gap: 2,
                  gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' },
                }}
              >
                {shortcuts.map((shortcut) => (
                  <Surface key={shortcut.key} component="article" sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                    <Typography component="h3" sx={{ m: 0, fontSize: '1.05rem', fontWeight: 800 }}>
                      {shortcut.title}
                    </Typography>
                    <Typography component="p" sx={{ m: 0, color: 'var(--surface-muted)', fontSize: '0.9rem', lineHeight: 1.6, flex: 1 }}>
                      {shortcut.description}
                    </Typography>
                    <Box>
                      <Button
                        component="a"
                        href={shortcut.href}
                        endIcon={<ArrowForwardIcon />}
                        sx={{ textTransform: 'none', fontWeight: 800 }}
                      >
                        Abrir seção
                      </Button>
                    </Box>
                  </Surface>
                ))}
              </Box>
            </>
          )}
        </>
      )}
    </PageContainer>
  );
}

export default BuscaPage;
