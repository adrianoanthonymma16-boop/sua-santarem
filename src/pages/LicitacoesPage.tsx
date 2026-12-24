import { useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import InputBase from '@mui/material/InputBase';
import Typography from '@mui/material/Typography';
import DescriptionIcon from '@mui/icons-material/Description';
import GavelIcon from '@mui/icons-material/Gavel';
import {
  EmptyState,
  ErrorState,
  ExternalLink,
  LoadingState,
  PageContainer,
  PageHeader,
  Pill,
  SectionHeading,
  StatCard,
  Surface,
} from '../components/Page';
import { PaginationControls } from '../components/PaginationControls';
import { formatBRL, formatNumber, normalizeText } from '../lib/format';
import { useMvp } from '../lib/mvp';
import { usePagination } from '../lib/pagination';

function LicitacoesPage() {
  const { state, retry } = useMvp('licitacoes');
  const [filter, setFilter] = useState('');

  const filtered = useMemo(() => {
    if (state.status !== 'success') return { licitacoes: [], contratos: [] };
    const query = normalizeText(filter);
    const matches = (text: string) => !query || normalizeText(text).includes(query);
    return {
      licitacoes: state.data.licitacoes
        .filter((item) =>
          matches(
            `${item.numero} ${item.titulo} ${item.objeto} ${item.categoria} ${item.status} ${item.local}`,
          ),
        )
        .sort((a, b) => b.id - a.id),
      contratos: state.data.contratos
        .filter((item) =>
          matches(
            `${item.numero} ${item.favorecido} ${item.cpfCnpj} ${item.licitacao} ${item.descricao}`,
          ),
        )
        .sort((a, b) => b.id - a.id),
    };
  }, [filter, state]);

  const filterKey = normalizeText(filter);
  const licitacoesPagination = usePagination(filtered.licitacoes, 8, filterKey);
  const contratosPagination = usePagination(filtered.contratos, 8, filterKey);

  if (state.status === 'loading') {
    return (
      <PageContainer>
        <PageHeader
          eyebrow="Portal da Transparência • Prefeitura"
          title="Licitações e contratos"
          description="Carregando processos licitatórios, contratos e documentos oficiais."
        />
        <LoadingState />
      </PageContainer>
    );
  }

  if (state.status === 'error') {
    return (
      <PageContainer>
        <PageHeader eyebrow="Portal da Transparência • Prefeitura" title="Licitações e contratos" />
        <ErrorState message={state.message} onRetry={retry} />
      </PageContainer>
    );
  }

  const totalContratos = state.data.contratos.reduce((sum, item) => sum + item.valor, 0);

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Portal da Transparência • Prefeitura"
        title="Licitações e contratos"
        description="Processos licitatórios publicados, anexos oficiais, contratos firmados, valores, favorecidos e links para os documentos em PDF."
        updatedAt={state.data.atualizadoEm}
      />

      <Box
        sx={{
          display: 'grid',
          gap: 2,
          gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' },
          mb: 3,
        }}
      >
        <StatCard label="Licitações publicadas" value={formatNumber(state.data.licitacoes.length)} helper="Publicações dos últimos meses disponíveis" />
        <StatCard label="Contratos publicados" value={formatNumber(state.data.contratos.length)} helper="Exercícios de 2025 e 2026" />
        <StatCard label="Valor total dos contratos" value={formatBRL(totalContratos)} helper="Soma dos contratos listados" />
      </Box>

      <Surface component="section" aria-label="Filtro de licitações e contratos" sx={{ mb: 3 }}>
        <Box
          sx={{
            display: 'flex',
            alignItems: { xs: 'stretch', md: 'center' },
            justifyContent: 'space-between',
            flexDirection: { xs: 'column', md: 'row' },
            gap: 1.5,
          }}
        >
          <Box>
            <Typography component="h2" sx={{ m: 0, fontSize: '1.1rem', fontWeight: 800 }}>
              Filtrar resultados
            </Typography>
            <Typography component="p" sx={{ m: 0, mt: 0.5, color: 'var(--surface-muted)', fontSize: '0.86rem' }}>
              Busque por número, objeto, categoria, favorecido ou CPF/CNPJ.
            </Typography>
          </Box>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              border: '1px solid var(--surface-border)',
              borderRadius: 2,
              px: 1.5,
              minWidth: { xs: '100%', md: 360 },
              bgcolor: 'var(--page-bg)',
            }}
          >
            <InputBase
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              placeholder="Ex.: SEMG, educação, contrato..."
              slotProps={{ input: { 'aria-label': 'Filtrar licitações e contratos' } }}
              sx={{ py: 1, fontSize: '0.9rem', color: 'var(--surface-fg)' }}
              fullWidth
            />
          </Box>
        </Box>
      </Surface>

      <Surface component="section" aria-labelledby="licitacoes-title" sx={{ mb: 3 }}>
        <SectionHeading
          id="licitacoes-title"
          title="Licitações"
          subtitle={`${formatNumber(filtered.licitacoes.length)} de ${formatNumber(state.data.licitacoes.length)} licitações exibidas.`}
        />
        {filtered.licitacoes.length === 0 ? (
          <EmptyState>Nenhuma licitação encontrada com o filtro informado.</EmptyState>
        ) : (
          <>
          <Box
            component="ul"
            sx={{
              listStyle: 'none',
              p: 0,
              m: 0,
              display: 'grid',
              gap: 2,
              gridTemplateColumns: { xs: '1fr', lg: 'repeat(2, minmax(0, 1fr))' },
            }}
          >
            {licitacoesPagination.pageItems.map((item) => (
              <Box
                component="li"
                key={`${item.id}-${item.numero}`}
                sx={{
                  border: '1px solid var(--surface-border)',
                  borderRadius: 2,
                  p: 2,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 1,
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
                  <GavelIcon sx={{ fontSize: 22, color: 'var(--brand-blue, #0b5597)', mt: 0.2, flexShrink: 0 }} aria-hidden="true" />
                  <Box sx={{ minWidth: 0 }}>
                    <Typography component="h3" sx={{ m: 0, fontSize: '0.98rem', fontWeight: 800, lineHeight: 1.4 }}>
                      {item.titulo || `${item.categoria} ${item.numero}`}
                    </Typography>
                    <Typography component="p" sx={{ m: 0, mt: 0.35, color: 'var(--surface-muted)', fontSize: '0.82rem' }}>
                      Nº {item.numero || 'não informado'}
                      {item.categoria ? ` • ${item.categoria}` : ''}
                    </Typography>
                  </Box>
                </Box>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                  {item.status && <Pill tone="info">{item.status}</Pill>}
                  {item.publicacao && <Pill>Publicação: {item.publicacao}</Pill>}
                  {item.abertura && <Pill>Abertura: {item.abertura}</Pill>}
                </Box>
                {item.objeto && (
                  <Typography component="p" sx={{ m: 0, fontSize: '0.88rem', lineHeight: 1.55 }}>
                    {item.objeto}
                  </Typography>
                )}
                {item.local && (
                  <Typography component="p" sx={{ m: 0, color: 'var(--surface-muted)', fontSize: '0.82rem', lineHeight: 1.5 }}>
                    Local: {item.local}
                  </Typography>
                )}
                {item.anexos.length > 0 && (
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.25, mt: 0.25 }}>
                    {item.anexos.map((attachment, index) => (
                      <ExternalLink key={`${attachment.url}-${index}`} href={attachment.url}>
                        {attachment.title || attachment.tipo || 'Abrir anexo'}
                      </ExternalLink>
                    ))}
                  </Box>
                )}
              </Box>
            ))}
          </Box>
          <PaginationControls
            page={licitacoesPagination.page}
            pageCount={licitacoesPagination.pageCount}
            total={licitacoesPagination.total}
            start={licitacoesPagination.start}
            end={licitacoesPagination.end}
            onPageChange={licitacoesPagination.setPage}
            itemLabel="licitações"
            ariaLabel="Paginação de licitações"
          />
          </>
        )}
      </Surface>

      <Surface component="section" aria-labelledby="contratos-title">
        <SectionHeading
          id="contratos-title"
          title="Contratos"
          subtitle={`${formatNumber(filtered.contratos.length)} de ${formatNumber(state.data.contratos.length)} contratos exibidos.`}
        />
        {filtered.contratos.length === 0 ? (
          <EmptyState>Nenhum contrato encontrado com o filtro informado.</EmptyState>
        ) : (
          <>
          <Box
            component="ul"
            sx={{
              listStyle: 'none',
              p: 0,
              m: 0,
              display: 'grid',
              gap: 2,
              gridTemplateColumns: { xs: '1fr', lg: 'repeat(2, minmax(0, 1fr))' },
            }}
          >
            {contratosPagination.pageItems.map((item) => (
              <Box
                component="li"
                key={`${item.id}-${item.ano}-${item.numero}`}
                sx={{
                  border: '1px solid var(--surface-border)',
                  borderRadius: 2,
                  p: 2,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 1,
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 1.5, flexWrap: 'wrap' }}>
                  <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1, minWidth: 0 }}>
                    <DescriptionIcon sx={{ fontSize: 22, color: 'var(--brand-blue, #0b5597)', mt: 0.2, flexShrink: 0 }} aria-hidden="true" />
                    <Box sx={{ minWidth: 0 }}>
                      <Typography component="h3" sx={{ m: 0, fontSize: '0.98rem', fontWeight: 800, lineHeight: 1.4 }}>
                        {item.numero || `Contrato ${item.id}`}
                      </Typography>
                      <Typography component="p" sx={{ m: 0, mt: 0.35, color: 'var(--surface-muted)', fontSize: '0.82rem' }}>
                        Exercício {item.ano}
                      </Typography>
                    </Box>
                  </Box>
                  <Pill tone="info">{formatBRL(item.valor)}</Pill>
                </Box>
                <Typography component="p" sx={{ m: 0, fontSize: '0.9rem', fontWeight: 700, lineHeight: 1.5 }}>
                  {item.favorecido || 'Favorecido não informado'}
                  {item.cpfCnpj ? ` • ${item.cpfCnpj}` : ''}
                </Typography>
                {item.licitacao && (
                  <Typography component="p" sx={{ m: 0, color: 'var(--surface-muted)', fontSize: '0.82rem', lineHeight: 1.5 }}>
                    Licitação: {item.licitacao}
                  </Typography>
                )}
                {(item.inicioVigencia || item.fimVigencia) && (
                  <Typography component="p" sx={{ m: 0, color: 'var(--surface-muted)', fontSize: '0.82rem', lineHeight: 1.5 }}>
                    Vigência: {item.inicioVigencia || '—'} a {item.fimVigencia || '—'}
                  </Typography>
                )}
                {item.descricao && (
                  <Typography component="p" sx={{ m: 0, fontSize: '0.88rem', lineHeight: 1.55 }}>
                    {item.descricao}
                  </Typography>
                )}
                {item.url && (
                  <Box sx={{ mt: 0.25 }}>
                    <ExternalLink href={item.url}>Abrir contrato (PDF)</ExternalLink>
                  </Box>
                )}
              </Box>
            ))}
          </Box>
          <PaginationControls
            page={contratosPagination.page}
            pageCount={contratosPagination.pageCount}
            total={contratosPagination.total}
            start={contratosPagination.start}
            end={contratosPagination.end}
            onPageChange={contratosPagination.setPage}
            itemLabel="contratos"
            ariaLabel="Paginação de contratos"
          />
          </>
        )}
        <Typography component="p" sx={{ m: 0, mt: 2, color: 'var(--surface-muted)', fontSize: '0.8rem', lineHeight: 1.55 }}>
          Fonte:{' '}
          <ExternalLink href={state.data.fonte}>Portal da Transparência — licitações, contratos e convênios</ExternalLink>
          . Os documentos são links diretos para os anexos oficiais da Prefeitura.
        </Typography>
      </Surface>
    </PageContainer>
  );
}

export default LicitacoesPage;
