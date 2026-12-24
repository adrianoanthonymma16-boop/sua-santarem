import { useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import InputBase from '@mui/material/InputBase';
import Typography from '@mui/material/Typography';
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
import { formatDate, formatNumber } from '../lib/format';
import {
  buildNormaHaystack,
  buildProjetoHaystack,
  formatNormaTitulo,
  formatProjetoTitle,
  matchesLeiTokens,
  SEM_TEMA,
  SEM_TEMA_LABEL,
  situacaoProjetoLabel,
  statusNormaLabel,
  tokenizeLeiQuery,
} from '../lib/leis';
import {
  useMvp,
  type NormaMunicipal,
  type ProjetoApresentado,
  type SituacaoProjeto,
  type StatusNorma,
} from '../lib/mvp';
import { usePagination } from '../lib/pagination';
import { buildLeisPath } from '../lib/router';

type LeisTab = 'normas' | 'projetos';
type StatusNormaFilter = 'vigentes' | 'todas' | StatusNorma;
type SituacaoProjetoFilter = 'todas' | SituacaoProjeto;

const PAGE_SIZE = 12;

const SELECT_SX = {
  border: '1px solid var(--surface-border)',
  borderRadius: 2,
  bgcolor: 'var(--page-bg)',
  color: 'var(--surface-fg)',
  font: 'inherit',
  fontWeight: 600,
  fontSize: '0.88rem',
  px: 1.25,
  py: 0.85,
  width: { xs: '100%', sm: 220 },
  minWidth: 0,
  maxWidth: '100%',
  cursor: 'pointer',
  '&:focus-visible': { outline: '2px solid var(--focus-ring)', outlineOffset: 2 },
  '& option': { color: '#12243a', backgroundColor: '#ffffff' },
} as const;

const CARD_SX = {
  border: '1px solid var(--surface-border)',
  borderRadius: 2,
  p: 2,
  display: 'flex',
  flexDirection: 'column',
  gap: 1.2,
  height: '100%',
  minWidth: 0,
} as const;

const LINK_BOX_SX = {
  border: '1px solid var(--surface-border)',
  borderRadius: 2,
  p: 1.5,
  bgcolor: 'var(--page-bg)',
} as const;

function FilterSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: Array<{ value: string; label: string }>;
  onChange: (value: string) => void;
}) {
  return (
    <Box
      component="label"
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: 0.5,
        minWidth: 0,
        maxWidth: '100%',
        flex: { xs: '1 1 100%', sm: '0 1 auto' },
      }}
    >
      <Typography
        component="span"
        sx={{ color: 'var(--surface-muted)', fontSize: '0.74rem', fontWeight: 700 }}
      >
        {label}
      </Typography>
      <Box
        component="select"
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        sx={SELECT_SX}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </Box>
    </Box>
  );
}

function statusTone(status: StatusNorma): 'positive' | 'info' | 'negative' {
  if (status === 'revogada') return 'negative';
  if (status === 'alterada') return 'info';
  return 'positive';
}

function situacaoTone(
  situacao: SituacaoProjeto,
): 'positive' | 'info' | 'neutral' {
  if (situacao === 'transformado') return 'positive';
  if (situacao === 'tramitando') return 'info';
  return 'neutral';
}

function ThemePills({ temas }: { temas: string[] }) {
  if (temas.length === 0) return <Pill>{SEM_TEMA_LABEL}</Pill>;
  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
      {temas.map((tema) => (
        <Pill key={tema}>{tema}</Pill>
      ))}
    </Box>
  );
}

function NormaCard({ norma }: { norma: NormaMunicipal }) {
  const revogadaPor = norma.revogadaPor ?? [];
  return (
    <Box component="li" sx={CARD_SX}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center' }}>
        <Pill tone={statusTone(norma.status)}>{statusNormaLabel(norma.status)}</Pill>
        <Pill>{norma.tipo}</Pill>
        <Pill>Data: {formatDate(norma.data)}</Pill>
      </Box>

      <Typography
        component="h3"
        sx={{ m: 0, fontSize: '1.05rem', fontWeight: 800, lineHeight: 1.35 }}
      >
        {formatNormaTitulo(norma)}
      </Typography>

      <Typography
        component="p"
        sx={{ m: 0, fontSize: '0.9rem', lineHeight: 1.6, whiteSpace: 'pre-line' }}
      >
        {norma.ementa || 'Ementa não informada no SAPL.'}
      </Typography>

      <ThemePills temas={norma.temas} />

      {revogadaPor.length > 0 && (
        <Box sx={LINK_BOX_SX}>
          <Typography component="p" sx={{ m: 0, fontSize: '0.8rem', fontWeight: 800 }}>
            Revogada por
          </Typography>
          <Box
            component="ul"
            sx={{ m: 0, mt: 0.75, pl: 2, display: 'grid', gap: 0.5 }}
          >
            {revogadaPor.map((item) => (
              <Typography
                key={item.id}
                component="li"
                sx={{ fontSize: '0.84rem', lineHeight: 1.5 }}
              >
                {item.textoIntegral ? (
                  <ExternalLink href={item.textoIntegral}>{item.titulo}</ExternalLink>
                ) : (
                  <strong>{item.titulo}</strong>
                )}
                {item.data ? ` • ${formatDate(item.data)}` : ''}
              </Typography>
            ))}
          </Box>
        </Box>
      )}

      <Box
        sx={{
          mt: 'auto',
          pt: 1,
          display: 'flex',
          flexWrap: 'wrap',
          gap: 1.5,
          alignItems: 'center',
        }}
      >
        {norma.textoIntegral ? (
          <ExternalLink href={norma.textoIntegral}>
            Abrir texto integral (PDF)
          </ExternalLink>
        ) : (
          <Typography
            component="span"
            sx={{ color: 'var(--surface-muted)', fontSize: '0.82rem' }}
          >
            Texto integral não disponível no SAPL.
          </Typography>
        )}
      </Box>
    </Box>
  );
}

function ProjetoCard({ projeto }: { projeto: ProjetoApresentado }) {
  return (
    <Box component="li" sx={CARD_SX}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center' }}>
        <Pill tone={situacaoTone(projeto.situacao)}>
          {situacaoProjetoLabel(projeto.situacao)}
        </Pill>
        <Pill>Apresentado em {formatDate(projeto.data)}</Pill>
      </Box>

      <Typography
        component="h3"
        sx={{ m: 0, fontSize: '1.05rem', fontWeight: 800, lineHeight: 1.35 }}
      >
        {formatProjetoTitle(projeto)}
      </Typography>

      <Typography
        component="p"
        sx={{ m: 0, fontSize: '0.9rem', lineHeight: 1.6, whiteSpace: 'pre-line' }}
      >
        {projeto.ementa || 'Ementa não informada no SAPL.'}
      </Typography>

      <ThemePills temas={projeto.temas} />

      {projeto.norma && (
        <Box sx={LINK_BOX_SX}>
          <Typography
            component="p"
            sx={{
              m: 0,
              color: 'var(--surface-muted)',
              fontSize: '0.74rem',
              fontWeight: 800,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
            }}
          >
            Norma vinculada
          </Typography>
          <Box
            sx={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: 1,
              mt: 0.5,
            }}
          >
            <Typography component="p" sx={{ m: 0, fontSize: '0.9rem', fontWeight: 800 }}>
              {projeto.norma.titulo}
            </Typography>
            <Pill tone={statusTone(projeto.norma.status)}>
              {statusNormaLabel(projeto.norma.status)}
            </Pill>
            {projeto.norma.data && <Pill>Data: {formatDate(projeto.norma.data)}</Pill>}
          </Box>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, mt: 1 }}>
            {projeto.norma.textoIntegral && (
              <ExternalLink href={projeto.norma.textoIntegral}>
                Abrir norma (PDF)
              </ExternalLink>
            )}
            <Box
              component="a"
              href={`#${buildLeisPath(projeto.norma.titulo, 'normas', projeto.norma.id)}`}
              sx={{
                color: 'var(--brand-blue, #0b5597)',
                fontWeight: 700,
                textDecoration: 'underline',
                textUnderlineOffset: '3px',
              }}
            >
              Ver no dossiê de leis
            </Box>
          </Box>
        </Box>
      )}

      {projeto.observacao && (
        <Typography
          component="p"
          sx={{
            m: 0,
            color: 'var(--surface-muted)',
            fontSize: '0.82rem',
            lineHeight: 1.55,
            whiteSpace: 'pre-line',
          }}
        >
          <strong>Observação do SAPL:</strong> {projeto.observacao}
        </Typography>
      )}

      <Box
        sx={{
          mt: 'auto',
          pt: 1,
          display: 'flex',
          flexWrap: 'wrap',
          gap: 1.5,
          alignItems: 'center',
        }}
      >
        {projeto.textoOriginal ? (
          <ExternalLink href={projeto.textoOriginal}>
            Abrir texto original (PDF)
          </ExternalLink>
        ) : (
          <Typography
            component="span"
            sx={{ color: 'var(--surface-muted)', fontSize: '0.82rem' }}
          >
            Texto original não disponível no SAPL.
          </Typography>
        )}
      </Box>
    </Box>
  );
}

function LeisPage({
  initialQuery = '',
  initialTab = null,
  initialId = null,
}: {
  initialQuery?: string;
  initialTab?: string | null;
  initialId?: string | null;
}) {
  const { state: leisState, retry: retryLeis } = useMvp('leis');
  const { state: projetosState, retry: retryProjetos } = useMvp('projetos');

  const [tab, setTab] = useState<LeisTab>(
    initialTab === 'projetos' ? 'projetos' : 'normas',
  );
  const [search, setSearch] = useState(initialQuery);
  const [focusId, setFocusId] = useState<number | null>(() => {
    const parsed = Number(initialId);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
  });
  const clearFocus = () => {
    if (focusId !== null) setFocusId(null);
  };

  const [temaNormas, setTemaNormas] = useState('todos');
  const [anoNormas, setAnoNormas] = useState('todos');
  const [tipoNormas, setTipoNormas] = useState('todos');
  // Direct links with a search term (global search and linked norms) must be
  // able to find altered or revoked norms as well; the plain page defaults to
  // vigent norms.
  const [statusNormas, setStatusNormas] = useState<StatusNormaFilter>(
    initialQuery.trim() || initialId ? 'todas' : 'vigentes',
  );

  const [temaProjetos, setTemaProjetos] = useState('todos');
  const [anoProjetos, setAnoProjetos] = useState('todos');
  const [tipoProjetos, setTipoProjetos] = useState('todos');
  const [situacaoProjetos, setSituacaoProjetos] =
    useState<SituacaoProjetoFilter>('todas');

  const normaIndex = useMemo(() => {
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

  const normaTypeOptions = useMemo(() => {
    const types = new Map<number, { label: string; count: number }>();
    for (const { norma } of normaIndex) {
      const existing = types.get(norma.tipoId);
      if (existing) existing.count += 1;
      else types.set(norma.tipoId, { label: norma.tipo, count: 1 });
    }
    return Array.from(types.entries())
      .map(([id, value]) => ({ id, ...value }))
      .sort((a, b) => a.label.localeCompare(b.label, 'pt-BR'))
      .map((item) => ({
        value: String(item.id),
        label: `${item.label} (${formatNumber(item.count)})`,
      }));
  }, [normaIndex]);

  const projetoTypeOptions = useMemo(() => {
    const types = new Map<number, { label: string; count: number }>();
    for (const { projeto } of projetoIndex) {
      const existing = types.get(projeto.tipoId);
      if (existing) existing.count += 1;
      else types.set(projeto.tipoId, { label: projeto.tipo, count: 1 });
    }
    return Array.from(types.entries())
      .map(([id, value]) => ({ id, ...value }))
      .sort((a, b) => a.label.localeCompare(b.label, 'pt-BR'))
      .map((item) => ({
        value: String(item.id),
        label: `${item.label} (${formatNumber(item.count)})`,
      }));
  }, [projetoIndex]);

  const filteredNormas = useMemo(() => {
    const tokens = tokenizeLeiQuery(search);
    return normaIndex
      .filter(({ norma, haystack }) => {
        if (focusId !== null) {
          if (norma.id !== focusId) return false;
        } else if (!matchesLeiTokens(haystack, tokens)) {
          return false;
        }
        if (temaNormas === SEM_TEMA) {
          if (norma.temas.length > 0) return false;
        } else if (temaNormas !== 'todos' && !norma.temas.includes(temaNormas)) {
          return false;
        }
        if (anoNormas !== 'todos' && String(norma.ano) !== anoNormas) return false;
        if (tipoNormas !== 'todos' && String(norma.tipoId) !== tipoNormas) return false;
        if (statusNormas === 'vigentes') {
          if (norma.status !== 'vigente') return false;
        } else if (statusNormas !== 'todas' && norma.status !== statusNormas) {
          return false;
        }
        return true;
      })
      .map(({ norma }) => norma);
  }, [normaIndex, search, focusId, temaNormas, anoNormas, tipoNormas, statusNormas]);

  const filteredProjetos = useMemo(() => {
    const tokens = tokenizeLeiQuery(search);
    return projetoIndex
      .filter(({ projeto, haystack }) => {
        if (focusId !== null) {
          if (projeto.id !== focusId) return false;
        } else if (!matchesLeiTokens(haystack, tokens)) {
          return false;
        }
        if (temaProjetos === SEM_TEMA) {
          if (projeto.temas.length > 0) return false;
        } else if (temaProjetos !== 'todos' && !projeto.temas.includes(temaProjetos)) {
          return false;
        }
        if (anoProjetos !== 'todos' && String(projeto.ano) !== anoProjetos) return false;
        if (tipoProjetos !== 'todos' && String(projeto.tipoId) !== tipoProjetos) {
          return false;
        }
        if (situacaoProjetos !== 'todas' && projeto.situacao !== situacaoProjetos) {
          return false;
        }
        return true;
      })
      .map(({ projeto }) => projeto);
  }, [
    projetoIndex,
    search,
    focusId,
    temaProjetos,
    anoProjetos,
    tipoProjetos,
    situacaoProjetos,
  ]);

  const normasResetKey = `${search}|${temaNormas}|${anoNormas}|${tipoNormas}|${statusNormas}`;
  const projetosResetKey = `${search}|${temaProjetos}|${anoProjetos}|${tipoProjetos}|${situacaoProjetos}`;
  const normasPagination = usePagination(filteredNormas, PAGE_SIZE, normasResetKey);
  const projetosPagination = usePagination(
    filteredProjetos,
    PAGE_SIZE,
    projetosResetKey,
  );

  const normasFilterActive =
    search.trim() !== '' ||
    focusId !== null ||
    temaNormas !== 'todos' ||
    anoNormas !== 'todos' ||
    tipoNormas !== 'todos' ||
    statusNormas !== 'vigentes';
  const projetosFilterActive =
    search.trim() !== '' ||
    focusId !== null ||
    temaProjetos !== 'todos' ||
    anoProjetos !== 'todos' ||
    tipoProjetos !== 'todos' ||
    situacaoProjetos !== 'todas';

  const clearNormasFilters = () => {
    setSearch('');
    setFocusId(null);
    setTemaNormas('todos');
    setAnoNormas('todos');
    setTipoNormas('todos');
    setStatusNormas('vigentes');
  };

  const clearProjetosFilters = () => {
    setSearch('');
    setFocusId(null);
    setTemaProjetos('todos');
    setAnoProjetos('todos');
    setTipoProjetos('todos');
    setSituacaoProjetos('todas');
  };

  const activeState = tab === 'normas' ? leisState : projetosState;

  const temaOptions = (temas: string[]) => [
    { value: 'todos', label: 'Todos os temas' },
    ...temas.map((tema) => ({ value: tema, label: tema })),
    { value: SEM_TEMA, label: SEM_TEMA_LABEL },
  ];

  const anoOptions = (anos: number[]) => [
    { value: 'todos', label: 'Todos os anos' },
    ...anos.map((ano) => ({ value: String(ano), label: String(ano) })),
  ];

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Câmara Municipal • SAPL"
        title="Leis do Município"
        description="Dossiê das leis e normas municipais e dos projetos apresentados na Câmara de Santarém, com busca por nome, número ou sigla, filtros por tema, ano, tipo e situação e links para os textos oficiais do SAPL."
        updatedAt={activeState.status === 'success' ? activeState.data.atualizadoEm : undefined}
      />

      <Box
        role="tablist"
        aria-label="Seções de leis do município"
        sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 3 }}
      >
        <Button
          role="tab"
          aria-selected={tab === 'normas'}
          onClick={() => {
            setTab('normas');
            setFocusId(null);
          }}
          variant={tab === 'normas' ? 'contained' : 'outlined'}
          sx={{
            textTransform: 'none',
            fontWeight: 700,
            ...(tab === 'normas'
              ? {
                  bgcolor: 'var(--brand-blue, #0b5597)',
                  '&:hover': { bgcolor: 'var(--brand-blue-strong, #073c6d)' },
                }
              : { borderColor: 'var(--surface-border)' }),
          }}
        >
          Leis e normas
          {leisState.status === 'success'
            ? ` (${formatNumber(leisState.data.totalNormas)})`
            : ''}
        </Button>
        <Button
          role="tab"
          aria-selected={tab === 'projetos'}
          onClick={() => {
            setTab('projetos');
            setFocusId(null);
          }}
          variant={tab === 'projetos' ? 'contained' : 'outlined'}
          sx={{
            textTransform: 'none',
            fontWeight: 700,
            ...(tab === 'projetos'
              ? {
                  bgcolor: 'var(--brand-blue, #0b5597)',
                  '&:hover': { bgcolor: 'var(--brand-blue-strong, #073c6d)' },
                }
              : { borderColor: 'var(--surface-border)' }),
          }}
        >
          Projetos apresentados
          {projetosState.status === 'success'
            ? ` (${formatNumber(projetosState.data.total)})`
            : ''}
        </Button>
      </Box>

      {tab === 'normas' && (
        <>
          {leisState.status === 'loading' && (
            <LoadingState label="Carregando leis e normas do SAPL…" />
          )}
          {leisState.status === 'error' && (
            <ErrorState message={leisState.message} onRetry={retryLeis} />
          )}
          {leisState.status === 'success' && (
            <>
              <Box
                sx={{
                  display: 'grid',
                  gap: 2,
                  gridTemplateColumns: {
                    xs: '1fr',
                    sm: 'repeat(2, 1fr)',
                    lg: 'repeat(4, 1fr)',
                  },
                  mb: 3,
                }}
              >
                <StatCard
                  label="Leis e normas cadastradas"
                  value={formatNumber(leisState.data.totalNormas)}
                  helper="Normas municipais disponíveis no SAPL"
                />
                <StatCard
                  label="Vigentes"
                  value={formatNumber(leisState.data.totalVigentes)}
                  helper="Sem revogação ou alteração registrada no SAPL"
                />
                <StatCard
                  label="Alteradas"
                  value={formatNumber(leisState.data.totalAlteradas)}
                  helper="Com relação de alteração registrada no SAPL"
                />
                <StatCard
                  label="Revogadas"
                  value={formatNumber(leisState.data.totalRevogadas)}
                  helper="Com revogação, suspensão ou inconstitucionalidade integral"
                />
              </Box>

              <Surface
                component="section"
                aria-label="Filtros de leis e normas"
                sx={{ mb: 3 }}
              >
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: { xs: 'stretch', md: 'center' },
                    justifyContent: 'space-between',
                    flexDirection: { xs: 'column', md: 'row' },
                    gap: 1.5,
                    mb: 2,
                  }}
                >
                  <Box>
                    <Typography component="h2" sx={{ m: 0, fontSize: '1.1rem', fontWeight: 800 }}>
                      Pesquisar e filtrar
                    </Typography>
                    <Typography
                      component="p"
                      sx={{
                        m: 0,
                        mt: 0.5,
                        color: 'var(--surface-muted)',
                        fontSize: '0.86rem',
                      }}
                    >
                      Busque pelo nome completo, número, sigla (LO, LC, ELO, DEC...), ementa ou tema.
                    </Typography>
                  </Box>
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      border: '1px solid var(--surface-border)',
                      borderRadius: 2,
                      px: 1.5,
                      minWidth: { xs: '100%', md: 420 },
                      bgcolor: 'var(--page-bg)',
                    }}
                  >
                    <InputBase
                      value={search}
                      onChange={(event) => {
                        setSearch(event.target.value);
                        clearFocus();
                      }}
                      placeholder="Ex.: Lei Ordinária nº 23.130/2026, LO 23130..."
                      slotProps={{ input: { 'aria-label': 'Buscar leis e normas' } }}
                      sx={{ py: 1, fontSize: '0.9rem', color: 'var(--surface-fg)' }}
                      fullWidth
                    />
                  </Box>
                </Box>

                <Box
                  sx={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'flex-end',
                    gap: 1.5,
                    p: 1.75,
                    border: '1px solid var(--surface-border)',
                    borderRadius: 2,
                    bgcolor: 'var(--page-bg)',
                  }}
                >
                  <FilterSelect
                    label="Tema"
                    value={temaNormas}
                    onChange={(value) => {
                      setTemaNormas(value);
                      clearFocus();
                    }}
                    options={temaOptions(leisState.data.temas)}
                  />
                  <FilterSelect
                    label="Ano"
                    value={anoNormas}
                    onChange={(value) => {
                      setAnoNormas(value);
                      clearFocus();
                    }}
                    options={anoOptions(leisState.data.anos)}
                  />
                  <FilterSelect
                    label="Tipo de norma"
                    value={tipoNormas}
                    onChange={(value) => {
                      setTipoNormas(value);
                      clearFocus();
                    }}
                    options={[
                      { value: 'todos', label: 'Todos os tipos' },
                      ...normaTypeOptions,
                    ]}
                  />
                  <FilterSelect
                    label="Situação"
                    value={statusNormas}
                    onChange={(value) => {
                      setStatusNormas(value as StatusNormaFilter);
                      clearFocus();
                    }}
                    options={[
                      { value: 'vigentes', label: 'Vigentes' },
                      { value: 'todas', label: 'Todas as situações' },
                      { value: 'alterada', label: 'Alteradas' },
                      { value: 'revogada', label: 'Revogadas' },
                    ]}
                  />
                  {normasFilterActive && (
                    <Button
                      onClick={clearNormasFilters}
                      size="small"
                      sx={{ textTransform: 'none', fontWeight: 700, mb: 0.25 }}
                    >
                      Limpar filtros
                    </Button>
                  )}
                  <Typography
                    component="p"
                    sx={{
                      m: 0,
                      ml: { md: 'auto' },
                      color: 'var(--surface-muted)',
                      fontSize: '0.82rem',
                    }}
                  >
                    {formatNumber(filteredNormas.length)} de{' '}
                    {formatNumber(leisState.data.totalNormas)} leis e normas
                  </Typography>
                </Box>
              </Surface>

              <Surface component="section" aria-labelledby="normas-title">
                <SectionHeading
                  id="normas-title"
                  title="Leis e normas do Município"
                  subtitle={
                    statusNormas === 'vigentes'
                      ? 'Exibindo por padrão as normas vigentes, sem revogação ou alteração registrada no SAPL.'
                      : 'Consulte as normas e suas situações derivadas das relações oficiais do SAPL.'
                  }
                />

                {filteredNormas.length === 0 ? (
                  <EmptyState>
                    Nenhuma lei ou norma encontrada com a busca e os filtros atuais.
                  </EmptyState>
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
                        gridTemplateColumns: {
                          xs: '1fr',
                          md: 'repeat(2, minmax(0, 1fr))',
                        },
                        alignItems: 'stretch',
                      }}
                    >
                      {normasPagination.pageItems.map((norma) => (
                        <NormaCard key={norma.id} norma={norma} />
                      ))}
                    </Box>
                    <PaginationControls
                      page={normasPagination.page}
                      pageCount={normasPagination.pageCount}
                      total={normasPagination.total}
                      start={normasPagination.start}
                      end={normasPagination.end}
                      onPageChange={normasPagination.setPage}
                      itemLabel="leis e normas"
                      ariaLabel="Paginação de leis e normas"
                    />
                  </>
                )}

                {leisState.data.observacao && (
                  <Typography
                    component="p"
                    sx={{
                      m: 0,
                      mt: 2.5,
                      pt: 2,
                      borderTop: '1px solid var(--surface-border)',
                      color: 'var(--surface-muted)',
                      fontSize: '0.82rem',
                      lineHeight: 1.6,
                    }}
                  >
                    {leisState.data.observacao}
                  </Typography>
                )}
              </Surface>
            </>
          )}
        </>
      )}

      {tab === 'projetos' && (
        <>
          {projetosState.status === 'loading' && (
            <LoadingState label="Carregando projetos apresentados no SAPL…" />
          )}
          {projetosState.status === 'error' && (
            <ErrorState message={projetosState.message} onRetry={retryProjetos} />
          )}
          {projetosState.status === 'success' && (
            <>
              <Box
                sx={{
                  display: 'grid',
                  gap: 2,
                  gridTemplateColumns: {
                    xs: '1fr',
                    sm: 'repeat(2, 1fr)',
                    lg: 'repeat(4, 1fr)',
                  },
                  mb: 3,
                }}
              >
                <StatCard
                  label="Projetos apresentados"
                  value={formatNumber(projetosState.data.total)}
                  helper="Matérias legislativas cadastradas no SAPL"
                />
                <StatCard
                  label="Transformados em norma"
                  value={formatNumber(projetosState.data.totalTransformados)}
                  helper="Com norma vinculada pelo campo matéria do SAPL"
                />
                <StatCard
                  label="Em tramitação"
                  value={formatNumber(projetosState.data.totalEmTramitacao)}
                  helper="Sem norma vinculada e marcados como em tramitação"
                />
                <StatCard
                  label="Fora de tramitação"
                  value={formatNumber(projetosState.data.totalForaTramitacao)}
                  helper="Sem norma vinculada e sem tramitação ativa no SAPL"
                />
              </Box>

              <Surface
                component="section"
                aria-label="Filtros de projetos apresentados"
                sx={{ mb: 3 }}
              >
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: { xs: 'stretch', md: 'center' },
                    justifyContent: 'space-between',
                    flexDirection: { xs: 'column', md: 'row' },
                    gap: 1.5,
                    mb: 2,
                  }}
                >
                  <Box>
                    <Typography component="h2" sx={{ m: 0, fontSize: '1.1rem', fontWeight: 800 }}>
                      Pesquisar e filtrar
                    </Typography>
                    <Typography
                      component="p"
                      sx={{
                        m: 0,
                        mt: 0.5,
                        color: 'var(--surface-muted)',
                        fontSize: '0.86rem',
                      }}
                    >
                      Busque pelo nome completo, número, sigla (PLO, PLC, PELO...), ementa ou tema.
                    </Typography>
                  </Box>
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      border: '1px solid var(--surface-border)',
                      borderRadius: 2,
                      px: 1.5,
                      minWidth: { xs: '100%', md: 420 },
                      bgcolor: 'var(--page-bg)',
                    }}
                  >
                    <InputBase
                      value={search}
                      onChange={(event) => {
                        setSearch(event.target.value);
                        clearFocus();
                      }}
                      placeholder="Ex.: Projeto de Lei Ordinária nº 1615/2026, PLO 1615/2026..."
                      slotProps={{ input: { 'aria-label': 'Buscar projetos apresentados' } }}
                      sx={{ py: 1, fontSize: '0.9rem', color: 'var(--surface-fg)' }}
                      fullWidth
                    />
                  </Box>
                </Box>

                <Box
                  sx={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'flex-end',
                    gap: 1.5,
                    p: 1.75,
                    border: '1px solid var(--surface-border)',
                    borderRadius: 2,
                    bgcolor: 'var(--page-bg)',
                  }}
                >
                  <FilterSelect
                    label="Tema"
                    value={temaProjetos}
                    onChange={(value) => {
                      setTemaProjetos(value);
                      clearFocus();
                    }}
                    options={temaOptions(projetosState.data.temas)}
                  />
                  <FilterSelect
                    label="Ano"
                    value={anoProjetos}
                    onChange={(value) => {
                      setAnoProjetos(value);
                      clearFocus();
                    }}
                    options={anoOptions(projetosState.data.anos)}
                  />
                  <FilterSelect
                    label="Tipo de projeto"
                    value={tipoProjetos}
                    onChange={(value) => {
                      setTipoProjetos(value);
                      clearFocus();
                    }}
                    options={[
                      { value: 'todos', label: 'Todos os tipos' },
                      ...projetoTypeOptions,
                    ]}
                  />
                  <FilterSelect
                    label="Situação"
                    value={situacaoProjetos}
                    onChange={(value) => {
                      setSituacaoProjetos(value as SituacaoProjetoFilter);
                      clearFocus();
                    }}
                    options={[
                      { value: 'todas', label: 'Todas as situações' },
                      { value: 'transformado', label: 'Transformado em norma' },
                      { value: 'tramitando', label: 'Em tramitação' },
                      { value: 'encerrado', label: 'Fora de tramitação' },
                    ]}
                  />
                  {projetosFilterActive && (
                    <Button
                      onClick={clearProjetosFilters}
                      size="small"
                      sx={{ textTransform: 'none', fontWeight: 700, mb: 0.25 }}
                    >
                      Limpar filtros
                    </Button>
                  )}
                  <Typography
                    component="p"
                    sx={{
                      m: 0,
                      ml: { md: 'auto' },
                      color: 'var(--surface-muted)',
                      fontSize: '0.82rem',
                    }}
                  >
                    {formatNumber(filteredProjetos.length)} de{' '}
                    {formatNumber(projetosState.data.total)} projetos
                  </Typography>
                </Box>
              </Surface>

              <Surface component="section" aria-labelledby="projetos-title">
                <SectionHeading
                  id="projetos-title"
                  title="Projetos apresentados"
                  subtitle="Projetos de lei, resolução, decreto legislativo e demais matérias, com a situação derivada dos dados oficiais do SAPL."
                />

                {filteredProjetos.length === 0 ? (
                  <EmptyState>
                    Nenhum projeto encontrado com a busca e os filtros atuais.
                  </EmptyState>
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
                        gridTemplateColumns: {
                          xs: '1fr',
                          md: 'repeat(2, minmax(0, 1fr))',
                        },
                        alignItems: 'stretch',
                      }}
                    >
                      {projetosPagination.pageItems.map((projeto) => (
                        <ProjetoCard key={projeto.id} projeto={projeto} />
                      ))}
                    </Box>
                    <PaginationControls
                      page={projetosPagination.page}
                      pageCount={projetosPagination.pageCount}
                      total={projetosPagination.total}
                      start={projetosPagination.start}
                      end={projetosPagination.end}
                      onPageChange={projetosPagination.setPage}
                      itemLabel="projetos"
                      ariaLabel="Paginação de projetos apresentados"
                    />
                  </>
                )}

                {projetosState.data.observacao && (
                  <Typography
                    component="p"
                    sx={{
                      m: 0,
                      mt: 2.5,
                      pt: 2,
                      borderTop: '1px solid var(--surface-border)',
                      color: 'var(--surface-muted)',
                      fontSize: '0.82rem',
                      lineHeight: 1.6,
                    }}
                  >
                    {projetosState.data.observacao}
                  </Typography>
                )}
              </Surface>
            </>
          )}
        </>
      )}
    </PageContainer>
  );
}

export default LeisPage;
