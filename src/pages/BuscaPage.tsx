import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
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
import {
  formatBRL,
  formatNumber,
  formatPercent,
  normalizeText,
} from '../lib/format';
import { useMvp } from '../lib/mvp';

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
};

function excerpt(value: string, max = 180): string {
  const clean = value.replace(/\s+/g, ' ').trim();
  return clean.length > max ? `${clean.slice(0, max).trimEnd()}…` : clean;
}

function BuscaPage({ query, portal }: { query: string; portal: string }) {
  const { state: vereadoresState, retry: retryVereadores } = useMvp('vereadores');
  const { state: prefeitoState, retry: retryPrefeito } = useMvp('prefeito');
  const { state: anuaisState, retry: retryAnuais } = useMvp('gastos-anuais');
  const { state: gastosState, retry: retryGastos } = useMvp('gastos');
  const { state: licitacoesState, retry: retryLicitacoes } = useMvp('licitacoes');

  const activePortal = PORTAL_LABELS[portal] ? portal : 'todos';
  const includeCamara = activePortal === 'todos' || activePortal === 'camara';
  const includePrefeito = activePortal === 'todos' || activePortal === 'prefeitura';
  const includeGastos =
    activePortal === 'todos' || activePortal === 'prefeitura' || activePortal === 'gastos';
  const includeLicitacoes =
    activePortal === 'todos' || activePortal === 'prefeitura' || activePortal === 'gastos';

  const relevantStates = [
    ...(includeCamara ? [vereadoresState] : []),
    ...(includePrefeito ? [prefeitoState] : []),
    ...(includeGastos ? [anuaisState, gastosState] : []),
    ...(includeLicitacoes ? [licitacoesState] : []),
  ];

  const loading = relevantStates.some((state) => state.status === 'loading');
  const failed = relevantStates.find((state) => state.status === 'error');

  const retryAll = () => {
    if (includeCamara && vereadoresState.status === 'error') retryVereadores();
    if (includePrefeito && prefeitoState.status === 'error') retryPrefeito();
    if (includeGastos && anuaisState.status === 'error') retryAnuais();
    if (includeGastos && gastosState.status === 'error') retryGastos();
    if (includeLicitacoes && licitacoesState.status === 'error') retryLicitacoes();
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
            description: `${formatNumber(vereador.projetosTotal)} projetos de lei • ${formatNumber(vereador.votosTotal)} votações • ${formatNumber(vereador.ausenciasTotal)} faltas`,
            href: `#/camara/${vereador.id}`,
            tag: 'Câmara',
          });
        }
        for (const project of vereador.projetos) {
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
            'comprovante',
            'pagamento',
          )
        ) {
          results.push({
            key: `comprovante-${item.empenhoId}-${index}`,
            group: 'Comprovantes de pagamento',
            title: `Comprovante do empenho nº ${item.numeroEmpenho || item.empenhoId}`,
            description: `${item.fornecedorPagamento || item.favorecido} • ${formatBRL(item.valorPagamento || item.valorPago)}`,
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
  }

  const grouped = new Map<string, SearchResult[]>();
  for (const result of results) {
    const list = grouped.get(result.group) ?? [];
    list.push(result);
    grouped.set(result.group, list);
  }

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Busca no portal"
        title={query ? `Resultados para “${query}”` : 'Pesquisar nos dados públicos'}
        description={`Portal selecionado: ${PORTAL_LABELS[activePortal]}. A busca consulta os snapshots oficiais já sincronizados da Câmara e da Prefeitura.`}
      />

      {!normalizedQuery && (
        <EmptyState>
          Digite um termo na barra de busca do topo para procurar por
          vereadores, projetos de lei, gastos, comprovantes, licitações ou
          contratos.
        </EmptyState>
      )}

      {normalizedQuery && loading && <LoadingState label="Consultando snapshots…" />}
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
              <Surface key={group} component="section" aria-label={group}>
                <Typography component="h2" sx={{ m: 0, mb: 1.5, fontSize: '1.2rem', fontWeight: 800 }}>
                  {group}
                  <Typography component="span" sx={{ ml: 1, color: 'var(--surface-muted)', fontSize: '0.86rem', fontWeight: 600 }}>
                    ({formatNumber(items.length)})
                  </Typography>
                </Typography>
                <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0, display: 'grid', gap: 1.5 }}>
                  {items.map((item) => {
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
              </Surface>
            ))}
          </Box>
        </>
      )}
    </PageContainer>
  );
}

export default BuscaPage;
