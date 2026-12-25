import { useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import InputBase from '@mui/material/InputBase';
import Typography from '@mui/material/Typography';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import EmailIcon from '@mui/icons-material/Email';
import EventBusyIcon from '@mui/icons-material/EventBusy';
import FactCheckIcon from '@mui/icons-material/FactCheck';
import HowToVoteIcon from '@mui/icons-material/HowToVote';
import DescriptionIcon from '@mui/icons-material/Description';
import ReportProblemIcon from '@mui/icons-material/ReportProblem';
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
import { VereadorPhoto } from '../components/VereadorPhoto';
import {
  formatDate,
  formatDateTime,
  formatNumber,
  formatScore,
  formatSignedScore,
  normalizeText,
} from '../lib/format';
import { usePagination } from '../lib/pagination';
import {
  useMvp,
  type AusenciaRecente,
  type NormaOrganica,
  type ProjetoLei,
  type RankingPesos,
  type Vereador,
  type VotoRecente,
} from '../lib/mvp';

const CARD_SX = {
  display: 'flex',
  flexDirection: 'column',
  flex: 1,
  width: '100%',
  height: '100%',
  gap: 1,
  textDecoration: 'none',
  color: 'inherit',
  transitionProperty: 'border-color, box-shadow',
  '&:hover': {
    borderColor: 'var(--brand-blue, #0b5597)',
    boxShadow: '0 12px 28px rgba(3, 24, 38, 0.12)',
  },
} as const;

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
  minWidth: 150,
  cursor: 'pointer',
  '&:focus-visible': { outline: '2px solid var(--focus-ring)', outlineOffset: 2 },
  '& option': { color: '#12243a', backgroundColor: '#ffffff' },
} as const;

const MONTH_NAMES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

type DetailTab = 'faltas' | 'votacoes' | 'projetos' | 'leis-organicas';

type DetailItem =
  | { kind: 'falta'; key: string; data: AusenciaRecente }
  | { kind: 'voto'; key: string; data: VotoRecente }
  | { kind: 'projeto'; key: string; data: ProjetoLei }
  | { kind: 'pelo'; key: string; data: ProjetoLei }
  | { kind: 'norma'; key: string; data: NormaOrganica };

function voteTone(vote: string): 'positive' | 'negative' | 'neutral' | 'info' {
  const normalized = normalizeText(vote);
  if (normalized === 'sim') return 'positive';
  if (normalized === 'nao' || normalized === 'não') return 'negative';
  if (normalized.includes('abst')) return 'info';
  return 'neutral';
}

function countLabel(value: number, singular: string, plural: string): string {
  return `${formatNumber(value)} ${value === 1 ? singular : plural}`;
}

function dateParts(value: string | null | undefined): {
  year: number | null;
  month: number | null;
} {
  const match = /^(\d{4})-(\d{2})/.exec((value ?? '').trim());
  if (!match) return { year: null, month: null };
  const year = Number(match[1]);
  const month = Number(match[2]);
  return {
    year: Number.isFinite(year) ? year : null,
    month: month >= 1 && month <= 12 ? month : null,
  };
}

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
    <Box component="label" sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
      <Typography
        component="span"
        sx={{ color: 'var(--surface-muted)', fontSize: '0.74rem', fontWeight: 700 }}
      >
        {label}
      </Typography>
      <Box
        component="select"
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

function RankingPanel({
  vereador,
  pesos,
  metodologia,
  totalVereadores,
}: {
  vereador: Vereador;
  pesos?: RankingPesos;
  metodologia?: string;
  totalVereadores: number;
}) {
  const metricas = vereador.metricas;
  if (!metricas) return null;
  const posicao = vereador.posicaoRanking ?? null;
  const rows: Array<{
    label: string;
    count: number;
    weight?: number;
    points: number;
  }> = [
    {
      label: 'Faltas injustificadas',
      count: metricas.faltasInjustificadas,
      weight: pesos?.faltaInjustificada,
      points: metricas.pontosFaltasInjustificadas,
    },
    {
      label: 'Faltas justificadas',
      count: metricas.faltasJustificadas,
      weight: pesos?.faltaJustificada,
      points: metricas.pontosFaltasJustificadas,
    },
    {
      label: 'Projetos não aprovados',
      count: metricas.projetosNaoAprovados,
      weight: pesos?.projetoApresentado,
      points: metricas.pontosProjetos,
    },
    {
      label: 'Projetos aprovados',
      count: metricas.projetosAprovados,
      weight: pesos?.projetoAprovado,
      points: metricas.pontosAprovados,
    },
    {
      label: 'Votações nominais',
      count: metricas.votacoes,
      weight: pesos?.votacao,
      points: metricas.pontosVotacoes,
    },
  ];

  return (
    <Surface component="section" aria-label="Ranking estimado" sx={{ mb: 3 }}>
      <Box
        sx={{
          display: 'flex',
          alignItems: { xs: 'flex-start', sm: 'center' },
          justifyContent: 'space-between',
          flexDirection: { xs: 'column', sm: 'row' },
          gap: 1.5,
          mb: 2,
        }}
      >
        <Box>
          <Typography component="h2" sx={{ m: 0, fontSize: '1.2rem', fontWeight: 800 }}>
            Ranking estimado
          </Typography>
          <Typography
            component="p"
            sx={{ m: 0, mt: 0.5, color: 'var(--surface-muted)', fontSize: '0.86rem', lineHeight: 1.5 }}
          >
            {posicao
              ? `${posicao}º lugar entre ${formatNumber(totalVereadores)} vereadores`
              : 'Posição não disponível neste snapshot'}{' '}
            • pontuação calculada com dados do mandato atual
          </Typography>
        </Box>
        <Box sx={{ textAlign: { xs: 'left', sm: 'right' } }}>
          <Pill tone="positive">
            {formatScore(metricas.pontuacao)} pts estimados
          </Pill>
        </Box>
      </Box>

      <Box
        component="dl"
        sx={{
          m: 0,
          display: 'grid',
          gap: 1.5,
          gridTemplateColumns: {
            xs: '1fr',
            sm: 'repeat(2, minmax(0, 1fr))',
            lg: 'repeat(5, minmax(0, 1fr))',
          },
        }}
      >
        {rows.map((row) => (
          <Box
            key={row.label}
            sx={{
              border: '1px solid var(--surface-border)',
              borderRadius: 2,
              p: 1.5,
              bgcolor: 'var(--page-bg)',
            }}
          >
            <Typography
              component="dt"
              sx={{ m: 0, color: 'var(--surface-muted)', fontSize: '0.76rem', fontWeight: 700 }}
            >
              {row.label}
            </Typography>
            <Typography
              component="dd"
              sx={{
                m: 0,
                mt: 0.5,
                fontSize: '1.15rem',
                fontWeight: 800,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {formatSignedScore(row.points)} pts
            </Typography>
            <Typography
              component="p"
              sx={{ m: 0, mt: 0.25, color: 'var(--surface-muted)', fontSize: '0.76rem' }}
            >
              {formatNumber(row.count)} registro(s)
              {row.weight !== undefined
                ? ` × ${formatSignedScore(row.weight)}`
                : ''}
            </Typography>
          </Box>
        ))}
      </Box>

      <Typography
        component="p"
        sx={{ m: 0, mt: 1.5, color: 'var(--surface-muted)', fontSize: '0.8rem', lineHeight: 1.55 }}
      >
        {metodologia ??
          'A pontuação é uma estimativa própria do portal, não uma nota oficial da Câmara Municipal. São usados apenas registros do mandato atual disponíveis no SAPL.'}{' '}
        <Box
          component="a"
          href="#/sobre"
          sx={{
            color: 'var(--brand-blue, #0b5597)',
            fontWeight: 700,
            textDecoration: 'underline',
            textUnderlineOffset: '3px',
          }}
        >
          Entenda a metodologia
        </Box>
        .
      </Typography>

    </Surface>
  );
}

function VereadorDetail({
  vereador,
  normasOrganicas,
  rankingPesos,
  rankingMetodologia,
  totalVereadores,
}: {
  vereador: Vereador;
  normasOrganicas: NormaOrganica[];
  rankingPesos?: RankingPesos;
  rankingMetodologia?: string;
  totalVereadores: number;
}) {
  const [tab, setTab] = useState<DetailTab>('faltas');
  const [yearFilter, setYearFilter] = useState('todos');
  const [monthFilter, setMonthFilter] = useState('todos');

  const ausencias = useMemo(
    () => vereador.ausencias ?? vereador.ausenciasRecentes ?? [],
    [vereador],
  );
  const votos = useMemo(
    () => vereador.votos ?? vereador.votosRecentes ?? [],
    [vereador],
  );
  const projetos = useMemo(() => vereador.projetos ?? [], [vereador]);
  const leisOrganicas = useMemo(
    () => vereador.leisOrganicas ?? [],
    [vereador],
  );
  const normas = useMemo(
    () => normasOrganicas ?? [],
    [normasOrganicas],
  );

  const voteEntries = Object.entries(vereador.votosPorTipo ?? {}).sort(
    (a, b) => b[1] - a[1],
  );

  const { yearOptions, monthOptions } = useMemo(() => {
    const years = new Set<number>();
    const months = new Set<number>();
    if (tab === 'faltas') {
      for (const absence of ausencias) {
        const part = dateParts(absence.data);
        if (part.year) years.add(part.year);
        if (part.month) months.add(part.month);
      }
    } else if (tab === 'votacoes') {
      for (const vote of votos) {
        const part = dateParts(vote.dataHora);
        if (part.year) years.add(part.year);
        if (part.month) months.add(part.month);
      }
    } else if (tab === 'projetos') {
      for (const project of projetos) {
        const part = dateParts(project.dataApresentacao);
        const year = part.year ?? (project.ano || null);
        if (year) years.add(year);
        if (part.month) months.add(part.month);
      }
    } else {
      for (const project of leisOrganicas) {
        const part = dateParts(project.dataApresentacao);
        const year = part.year ?? (project.ano || null);
        if (year) years.add(year);
        if (part.month) months.add(part.month);
      }
      for (const norma of normas) {
        const part = dateParts(norma.data);
        const year = part.year ?? (norma.ano || null);
        if (year) years.add(year);
        if (part.month) months.add(part.month);
      }
    }
    return {
      yearOptions: [...years].sort((a, b) => b - a),
      monthOptions: [...months].sort((a, b) => a - b),
    };
  }, [tab, ausencias, votos, projetos, leisOrganicas, normas]);

  const effectiveYear =
    yearFilter !== 'todos' && yearOptions.includes(Number(yearFilter))
      ? Number(yearFilter)
      : null;
  const effectiveMonth =
    monthFilter !== 'todos' && monthOptions.includes(Number(monthFilter))
      ? Number(monthFilter)
      : null;

  const matchesPeriod = (value: string, fallbackYear?: number): boolean => {
    const part = dateParts(value);
    const year = part.year ?? fallbackYear ?? null;
    if (effectiveYear !== null && year !== effectiveYear) return false;
    if (effectiveMonth !== null && part.month !== effectiveMonth) return false;
    return true;
  };

  let items: DetailItem[];
  if (tab === 'faltas') {
    items = ausencias
      .filter((absence) => matchesPeriod(absence.data))
      .map((absence, index) => ({
        kind: 'falta' as const,
        key: `falta-${absence.data}-${absence.hora}-${index}`,
        data: absence,
      }));
  } else if (tab === 'votacoes') {
    items = votos
      .filter((vote) => matchesPeriod(vote.dataHora))
      .map((vote, index) => ({
        kind: 'voto' as const,
        key: `voto-${vote.dataHora}-${index}`,
        data: vote,
      }));
  } else if (tab === 'projetos') {
    items = projetos
      .filter((project) => matchesPeriod(project.dataApresentacao, project.ano))
      .map((project) => ({
        kind: 'projeto' as const,
        key: `projeto-${project.id}`,
        data: project,
      }));
  } else {
    const peloItems: DetailItem[] = leisOrganicas
      .filter((project) => matchesPeriod(project.dataApresentacao, project.ano))
      .map((project) => ({
        kind: 'pelo' as const,
        key: `pelo-${project.id}`,
        data: project,
      }));
    const normaItems: DetailItem[] = normas
      .filter((norma) => matchesPeriod(norma.data, norma.ano))
      .map((norma) => ({
        kind: 'norma' as const,
        key: `norma-${norma.id}`,
        data: norma,
      }));
    items = [...peloItems, ...normaItems].sort((a, b) => {
      const dateA = a.kind === 'norma' ? a.data.data : a.kind === 'pelo' ? a.data.dataApresentacao : '';
      const dateB = b.kind === 'norma' ? b.data.data : b.kind === 'pelo' ? b.data.dataApresentacao : '';
      return dateB.localeCompare(dateA);
    });
  }

  const pagination = usePagination(
    items,
    8,
    `${tab}|${yearFilter}|${monthFilter}`,
  );

  const tabTotals: Record<DetailTab, number> = {
    faltas: vereador.metricas?.faltasJustificadas ?? vereador.ausenciasTotal,
    votacoes: vereador.metricas?.votacoes ?? vereador.votosTotal,
    projetos: projetos.length,
    'leis-organicas':
      (vereador.leisOrganicasTotal ?? leisOrganicas.length) + normas.length,
  };

  const filterActive = yearFilter !== 'todos' || monthFilter !== 'todos';
  const clearFilters = () => {
    setYearFilter('todos');
    setMonthFilter('todos');
  };

  const emptyMessage =
    tab === 'faltas'
      ? 'Nenhuma falta justificada registrada para este vereador no mandato atual.'
      : tab === 'votacoes'
        ? 'Nenhuma votação nominal registrada para este vereador no mandato atual.'
        : tab === 'projetos'
          ? 'Nenhum projeto de autoria deste vereador foi encontrado no mandato atual.'
          : 'Nenhuma Lei Orgânica, emenda ou Projeto de Emenda à Lei Orgânica (PELO) foi encontrado.';

  const tabSubtitle: Record<DetailTab, string> = {
    faltas:
      'Justificativas de ausência protocoladas no mandato atual, ordenadas por data. Faltas injustificadas não aparecem nesta lista; entram apenas na pontuação estimada do ranking.',
    votacoes: 'Votos nominais registrados no mandato atual, mais recentes primeiro.',
    projetos:
      'Projetos de autoria do vereador no mandato atual — lei ordinária, complementar, resolução, decreto legislativo, anteprojeto e lei de terras. Os PELO ficam na aba Leis Orgânicas.',
    'leis-organicas':
      'Lei Orgânica municipal, emendas promulgadas e Projetos de Emenda à Lei Orgânica (PELO) de autoria do vereador, conforme normas e matérias do SAPL.',
  };

  return (
    <>
      <Box sx={{ mb: 2 }}>
        <Button
          component="a"
          href="#/camara"
          startIcon={<ArrowBackIcon />}
          sx={{ textTransform: 'none', fontWeight: 700 }}
        >
          Voltar para vereadores
        </Button>
      </Box>

      <PageHeader
        eyebrow="Câmara Municipal • Vereador"
        title={vereador.nome}
        description={
          vereador.nomeCompleto && vereador.nomeCompleto !== vereador.nome
            ? vereador.nomeCompleto
            : undefined
        }
      >
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
          <Pill tone="info">
            Mandato {formatDate(vereador.mandatoInicio)} a {formatDate(vereador.mandatoFim)}
          </Pill>
          {vereador.votosRecebidos !== null && (
            <Pill>{formatNumber(vereador.votosRecebidos)} votos recebidos</Pill>
          )}
          {vereador.posicaoRanking !== null &&
            vereador.posicaoRanking !== undefined &&
            vereador.metricas && (
              <Pill tone="positive">
                {vereador.posicaoRanking}º lugar no ranking estimado •{' '}
                {formatScore(vereador.metricas.pontuacao)} pts
              </Pill>
            )}
        </Box>
      </PageHeader>

      <RankingPanel
        vereador={vereador}
        pesos={rankingPesos}
        metodologia={rankingMetodologia}
        totalVereadores={totalVereadores}
      />

      <Box
        sx={{
          display: 'grid',
          gap: 2,
          gridTemplateColumns: {
            xs: '1fr',
            sm: 'repeat(2, minmax(0, 1fr))',
            lg: 'repeat(5, minmax(0, 1fr))',
          },
          mb: 3,
        }}
      >
        <StatCard
          label="Presenças registradas"
          value={formatNumber(vereador.presencasTotal)}
          helper="Sessões plenárias no mandato atual"
        />
        <StatCard
          label="Faltas injustificadas"
          value={formatNumber(
            vereador.metricas?.faltasInjustificadas ?? 0,
          )}
          helper="Sessões ordinárias sem presença nem justificativa"
        />
        <StatCard
          label="Faltas justificadas"
          value={formatNumber(
            vereador.metricas?.faltasJustificadas ?? vereador.ausenciasTotal,
          )}
          helper="Justificativas de ausência no mandato atual"
        />
        <StatCard
          label="Votações nominais"
          value={formatNumber(vereador.votosTotal)}
          helper="Votos registrados no mandato atual"
        />
        <StatCard
          label="Projetos e PELO"
          value={formatNumber(
            vereador.metricas?.projetosApresentados ??
              projetos.length + leisOrganicas.length,
          )}
          helper="Apresentados no mandato atual (todos os tipos)"
        />
      </Box>

      <Box
        sx={{
          display: 'grid',
          gap: 2,
          gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 2fr) minmax(280px, 1fr)' },
          alignItems: 'start',
        }}
      >
        <Surface component="section" aria-label="Atuação parlamentar">
          <Box
            role="tablist"
            aria-label="Seções do perfil do vereador"
            sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 2.5 }}
          >
            {(
              [
                ['faltas', `Faltas justificadas (${formatNumber(tabTotals.faltas)})`],
                ['votacoes', `Votações (${formatNumber(tabTotals.votacoes)})`],
                ['projetos', `Projetos (${formatNumber(tabTotals.projetos)})`],
                [
                  'leis-organicas',
                  `Leis Orgânicas (${formatNumber(tabTotals['leis-organicas'])})`,
                ],
              ] as const
            ).map(([key, label]) => (
              <Button
                key={key}
                role="tab"
                aria-selected={tab === key}
                onClick={() => {
                  setTab(key);
                  setYearFilter('todos');
                  setMonthFilter('todos');
                }}
                variant={tab === key ? 'contained' : 'outlined'}
                sx={{
                  textTransform: 'none',
                  fontWeight: 700,
                  ...(tab === key
                    ? {
                        bgcolor: 'var(--brand-blue, #0b5597)',
                        '&:hover': { bgcolor: 'var(--brand-blue-strong, #073c6d)' },
                      }
                    : { borderColor: 'var(--surface-border)' }),
                }}
              >
                {label}
              </Button>
            ))}
          </Box>

          <Box role="tabpanel" aria-label="Registros do vereador">
            <SectionHeading
              title={
                tab === 'faltas'
                  ? 'Faltas justificadas e justificativas de ausência'
                  : tab === 'votacoes'
                    ? 'Votos registrados'
                    : tab === 'projetos'
                      ? 'Projetos apresentados'
                      : 'Leis Orgânicas e Emendas'
              }
              subtitle={tabSubtitle[tab]}
            />

            <Box
              sx={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'flex-end',
                gap: 1.5,
                mb: 2.5,
                p: 1.75,
                border: '1px solid var(--surface-border)',
                borderRadius: 2,
                bgcolor: 'var(--page-bg)',
              }}
            >
              <FilterSelect
                label="Ano"
                value={effectiveYear === null ? 'todos' : String(effectiveYear)}
                onChange={setYearFilter}
                options={[
                  { value: 'todos', label: 'Todos os anos' },
                  ...yearOptions.map((year) => ({
                    value: String(year),
                    label: String(year),
                  })),
                ]}
              />
              {monthOptions.length > 0 && (
                <FilterSelect
                  label="Mês"
                  value={effectiveMonth === null ? 'todos' : String(effectiveMonth)}
                  onChange={setMonthFilter}
                  options={[
                    { value: 'todos', label: 'Todos os meses' },
                    ...monthOptions.map((month) => ({
                      value: String(month),
                      label: MONTH_NAMES[month - 1] ?? String(month),
                    })),
                  ]}
                />
              )}
              {filterActive && (
                <Button
                  onClick={clearFilters}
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
                {formatNumber(items.length)} registro(s) no período selecionado
              </Typography>
            </Box>

            {tab === 'votacoes' && voteEntries.length > 0 && !filterActive && (
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 2 }}>
                {voteEntries.map(([vote, total]) => (
                  <Pill key={vote} tone={voteTone(vote)}>
                    {vote}: {formatNumber(total)}
                  </Pill>
                ))}
              </Box>
            )}

            {items.length === 0 ? (
              <EmptyState>
                {filterActive
                  ? 'Nenhum registro encontrado para o ano ou mês selecionado.'
                  : emptyMessage}
              </EmptyState>
            ) : (
              <>
                <Box
                  component="ul"
                  sx={{ listStyle: 'none', p: 0, m: 0, display: 'grid', gap: 1.5 }}
                >
                  {pagination.pageItems.map((item) => {
                    if (item.kind === 'falta') {
                      const absence = item.data;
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
                          <Box
                            sx={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              gap: 1,
                              flexWrap: 'wrap',
                            }}
                          >
                            <Typography component="p" sx={{ m: 0, fontWeight: 800 }}>
                              {formatDate(absence.data)}
                              {absence.hora ? ` • ${absence.hora}` : ''}
                            </Typography>
                            {absence.anexo ? (
                              <ExternalLink href={absence.anexo}>
                                Abrir justificativa (PDF)
                              </ExternalLink>
                            ) : (
                              <Pill>Sem anexo disponível</Pill>
                            )}
                          </Box>
                          {absence.observacao && (
                            <Typography
                              component="p"
                              sx={{
                                m: 0,
                                mt: 1,
                                color: 'var(--surface-muted)',
                                fontSize: '0.9rem',
                                lineHeight: 1.55,
                              }}
                            >
                              {absence.observacao}
                            </Typography>
                          )}
                        </Box>
                      );
                    }

                    if (item.kind === 'voto') {
                      const vote = item.data;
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
                          <Box
                            sx={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 1,
                              flexWrap: 'wrap',
                              mb: 0.75,
                            }}
                          >
                            <Pill tone={voteTone(vote.voto)}>{vote.voto || 'Sem voto'}</Pill>
                            <Typography
                              component="span"
                              sx={{ color: 'var(--surface-muted)', fontSize: '0.82rem' }}
                            >
                              {formatDateTime(vote.dataHora)}
                            </Typography>
                          </Box>
                          <Typography
                            component="p"
                            sx={{ m: 0, fontSize: '0.9rem', lineHeight: 1.55 }}
                          >
                            {vote.descricao}
                          </Typography>
                        </Box>
                      );
                    }

                    if (item.kind === 'pelo') {
                      const project = item.data;
                      return (
                        <Box
                          component="li"
                          key={item.key}
                          sx={{
                            border: '1px solid var(--surface-border)',
                            borderRadius: 2,
                            p: 1.75,
                            bgcolor: 'var(--page-bg)',
                          }}
                        >
                          <Box
                            sx={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              gap: 1,
                              flexWrap: 'wrap',
                              mb: 0.75,
                            }}
                          >
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                              <Pill tone="info">PELO • autoria deste vereador</Pill>
                              <Typography component="p" sx={{ m: 0, fontWeight: 800 }}>
                                {project.tipo} nº {project.numero}/{project.ano}
                              </Typography>
                            </Box>
                            <Typography component="span" sx={{ color: 'var(--surface-muted)', fontSize: '0.82rem' }}>
                              {formatDate(project.dataApresentacao)}
                            </Typography>
                          </Box>
                          <Typography
                            component="p"
                            sx={{ m: 0, fontSize: '0.9rem', lineHeight: 1.6, whiteSpace: 'pre-line' }}
                          >
                            {project.ementa || 'Ementa não informada pela Câmara.'}
                          </Typography>
                          {project.norma && (
                            <Box
                              sx={{
                                mt: 1,
                                display: 'flex',
                                flexWrap: 'wrap',
                                alignItems: 'center',
                                gap: 1,
                              }}
                            >
                              <Pill tone="positive">
                                Promulgado •{' '}
                                {project.norma.titulo ||
                                  `${project.norma.tipo} nº ${project.norma.numero}/${project.norma.ano}`}
                              </Pill>
                              {project.norma.textoIntegral && (
                                <ExternalLink href={project.norma.textoIntegral}>
                                  Abrir norma oficial (PDF)
                                </ExternalLink>
                              )}
                            </Box>
                          )}
                        </Box>
                      );
                    }

                    if (item.kind === 'norma') {
                      const norma = item.data;
                      const isLeiOrganica = norma.tipo === 'Lei Orgânica';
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
                          <Box
                            sx={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              gap: 1,
                              flexWrap: 'wrap',
                              mb: 0.75,
                            }}
                          >
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                              <Pill tone={isLeiOrganica ? 'positive' : 'info'}>{norma.tipo}</Pill>
                              <Typography component="p" sx={{ m: 0, fontWeight: 800 }}>
                                {norma.tipo} nº {norma.numero}/{norma.ano}
                              </Typography>
                            </Box>
                            <Typography component="span" sx={{ color: 'var(--surface-muted)', fontSize: '0.82rem' }}>
                              {formatDate(norma.data)}
                            </Typography>
                          </Box>
                          <Typography
                            component="p"
                            sx={{ m: 0, fontSize: '0.9rem', lineHeight: 1.6, whiteSpace: 'pre-line' }}
                          >
                            {norma.ementa || 'Ementa não informada pela Câmara.'}
                          </Typography>
                          {norma.textoIntegral && (
                            <Box sx={{ mt: 1 }}>
                              <ExternalLink href={norma.textoIntegral}>
                                Abrir texto oficial (PDF)
                              </ExternalLink>
                            </Box>
                          )}
                        </Box>
                      );
                    }

                    const project = item.data;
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
                        <Box
                          sx={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 1,
                            flexWrap: 'wrap',
                            mb: 0.75,
                          }}
                        >
                          <Typography component="p" sx={{ m: 0, fontWeight: 800 }}>
                            {project.tipo} nº {project.numero}/{project.ano}
                          </Typography>
                          <Pill tone="info">{formatDate(project.dataApresentacao)}</Pill>
                        </Box>
                        <Typography
                          component="p"
                          sx={{
                            m: 0,
                            fontSize: '0.9rem',
                            lineHeight: 1.6,
                            whiteSpace: 'pre-line',
                          }}
                        >
                          {project.ementa || 'Ementa não informada pela Câmara.'}
                        </Typography>
                        {project.norma && (
                          <Box
                            sx={{
                              mt: 1,
                              display: 'flex',
                              flexWrap: 'wrap',
                              alignItems: 'center',
                              gap: 1,
                            }}
                          >
                            <Pill tone="positive">
                              Aprovado •{' '}
                              {project.norma.titulo ||
                                `${project.norma.tipo} nº ${project.norma.numero}/${project.norma.ano}`}
                            </Pill>
                            {project.norma.textoIntegral && (
                              <ExternalLink href={project.norma.textoIntegral}>
                                Abrir norma oficial (PDF)
                              </ExternalLink>
                            )}
                          </Box>
                        )}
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
                  itemLabel="registros"
                  ariaLabel="Paginação de registros do vereador"
                />
              </>
            )}

            {tab === 'leis-organicas' && (
              <Typography
                component="p"
                sx={{
                  m: 0,
                  mt: 2,
                  color: 'var(--surface-muted)',
                  fontSize: '0.8rem',
                  lineHeight: 1.55,
                }}
              >
                A lista reúne as normas jurídicas do SAPL — a Lei Orgânica
                municipal e as Emendas promulgadas — e os Projetos de Emenda à
                Lei Orgânica (PELO) de autoria deste vereador. Quando um PELO já
                foi promulgado, o vínculo com a emenda correspondente é exibido
                no próprio registro.
              </Typography>
            )}
          </Box>
        </Surface>

        <Surface component="aside" aria-label="Dados de contato e mandato">
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.75, mb: 2 }}>
            <VereadorPhoto nome={vereador.nome} foto={vereador.foto} variant="detail" />
            <Typography component="span" sx={{ color: 'var(--surface-muted)', fontSize: '0.74rem', textAlign: 'center' }}>
              Foto oficial — SAPL da Câmara Municipal
            </Typography>
          </Box>
          <Typography component="h2" sx={{ m: 0, mb: 1.5, fontSize: '1.1rem', fontWeight: 800 }}>
            Contato e mandato
          </Typography>
          <Box component="dl" sx={{ m: 0, display: 'grid', gap: 1.25 }}>
            <Box>
              <Typography component="dt" sx={{ color: 'var(--surface-muted)', fontSize: '0.78rem', fontWeight: 700 }}>
                E-mail
              </Typography>
              <Typography component="dd" sx={{ m: 0, mt: 0.25, fontSize: '0.9rem', overflowWrap: 'anywhere' }}>
                {vereador.email ? (
                  <ExternalLink href={`mailto:${vereador.email}`}>{vereador.email}</ExternalLink>
                ) : (
                  'Não informado'
                )}
              </Typography>
            </Box>
            <Box>
              <Typography component="dt" sx={{ color: 'var(--surface-muted)', fontSize: '0.78rem', fontWeight: 700 }}>
                Telefone
              </Typography>
              <Typography component="dd" sx={{ m: 0, mt: 0.25, fontSize: '0.9rem' }}>
                {vereador.telefone || 'Não informado'}
              </Typography>
            </Box>
            <Box>
              <Typography component="dt" sx={{ color: 'var(--surface-muted)', fontSize: '0.78rem', fontWeight: 700 }}>
                Profissão
              </Typography>
              <Typography component="dd" sx={{ m: 0, mt: 0.25, fontSize: '0.9rem' }}>
                {vereador.profissao || 'Não informada'}
              </Typography>
            </Box>
            <Box>
              <Typography component="dt" sx={{ color: 'var(--surface-muted)', fontSize: '0.78rem', fontWeight: 700 }}>
                Presenças e faltas no mandato
              </Typography>
              <Typography component="dd" sx={{ m: 0, mt: 0.25, fontSize: '0.9rem', lineHeight: 1.5 }}>
                {countLabel(vereador.presencasTotal, 'presença', 'presenças')},{' '}
                {countLabel(
                  vereador.metricas?.faltasJustificadas ?? vereador.ausenciasTotal,
                  'falta justificada',
                  'faltas justificadas',
                )}{' '}
                e{' '}
                {countLabel(
                  vereador.metricas?.faltasInjustificadas ?? 0,
                  'falta injustificada',
                  'faltas injustificadas',
                )}
              </Typography>
            </Box>
          </Box>
          <Typography
            component="p"
            sx={{ m: 0, mt: 2, color: 'var(--surface-muted)', fontSize: '0.8rem', lineHeight: 1.5 }}
          >
            Dados do SAPL da Câmara Municipal. Consulte também o{' '}
            <ExternalLink href="https://sapl.santarem.pa.leg.br/">portal oficial do SAPL</ExternalLink>.
          </Typography>
        </Surface>
      </Box>
    </>
  );
}

function CamaraPage({ id }: { id?: string }) {
  const { state, retry } = useMvp('vereadores');
  const [filter, setFilter] = useState('');

  const vereadores = useMemo(
    () =>
      state.status === 'success'
        ? [...state.data.vereadores].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
        : [],
    [state],
  );

  const filtered = useMemo(() => {
    const query = normalizeText(filter);
    if (!query) return vereadores;
    return vereadores.filter((vereador) =>
      normalizeText(
        `${vereador.nome} ${vereador.nomeCompleto} ${vereador.email} ${vereador.profissao}`,
      ).includes(query),
    );
  }, [filter, vereadores]);

  const pagination = usePagination(filtered, 12, normalizeText(filter));

  if (state.status === 'loading') {
    return (
      <PageContainer>
        <PageHeader
          eyebrow="Câmara Municipal"
          title="Vereadores de Santarém"
          description="Carregando presenças, faltas, votações e projetos de lei."
        />
        <LoadingState />
      </PageContainer>
    );
  }

  if (state.status === 'error') {
    return (
      <PageContainer>
        <PageHeader eyebrow="Câmara Municipal" title="Vereadores de Santarém" />
        <ErrorState message={state.message} onRetry={retry} />
      </PageContainer>
    );
  }

  if (id) {
    const numericId = Number(id);
    const vereador = state.data.vereadores.find((item) => item.id === numericId);
    if (!vereador) {
      return (
        <PageContainer>
          <PageHeader eyebrow="Câmara Municipal" title="Vereador não encontrado" />
          <EmptyState>
            Não encontramos um vereador com o identificador informado nos dados
            atuais da Câmara.{' '}
            <Box component="a" href="#/camara" sx={{ fontWeight: 700 }}>
              Voltar para a lista
            </Box>
            .
          </EmptyState>
        </PageContainer>
      );
    }
    return (
      <PageContainer>
        <VereadorDetail
          vereador={vereador}
          normasOrganicas={state.data.normasOrganicas ?? []}
          rankingPesos={state.data.rankingPesos}
          rankingMetodologia={state.data.rankingMetodologia}
          totalVereadores={state.data.total}
        />
      </PageContainer>
    );
  }

  const totalProjetos = vereadores.reduce(
    (sum, item) =>
      sum +
      (item.metricas?.projetosApresentados ??
        item.projetosTotal +
          (item.leisOrganicasTotal ?? item.leisOrganicas?.length ?? 0)),
    0,
  );
  const totalVotos = vereadores.reduce(
    (sum, item) => sum + (item.metricas?.votacoes ?? item.votosTotal),
    0,
  );
  const totalFaltasJustificadas = vereadores.reduce(
    (sum, item) =>
      sum + (item.metricas?.faltasJustificadas ?? item.ausenciasTotal),
    0,
  );
  const totalFaltasInjustificadas = vereadores.reduce(
    (sum, item) => sum + (item.metricas?.faltasInjustificadas ?? 0),
    0,
  );

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Câmara Municipal"
        title="Vereadores de Santarém"
        description={`Legislatura ${state.data.legislatura}. Presenças, faltas justificadas e injustificadas, votações nominais, projetos, aprovações e leis orgânicas no mandato atual, conforme os registros públicos do SAPL, com ranking estimado próprio do portal.`}
        updatedAt={state.data.rankingAtualizadoEm ?? state.data.atualizadoEm}
      />

      <Box
        sx={{
          display: 'grid',
          gap: 2,
          gridTemplateColumns: {
            xs: '1fr',
            sm: 'repeat(2, minmax(0, 1fr))',
            lg: 'repeat(5, minmax(0, 1fr))',
          },
          mb: 3,
        }}
      >
        <StatCard label="Vereadores" value={formatNumber(state.data.total)} helper="Mandatos ativos na legislatura" />
        <StatCard label="Projetos e PELO" value={formatNumber(totalProjetos)} helper="Apresentados no mandato atual (todos os tipos)" />
        <StatCard label="Votações nominais" value={formatNumber(totalVotos)} helper="Votos registrados no mandato atual" />
        <StatCard label="Faltas injustificadas" value={formatNumber(totalFaltasInjustificadas)} helper="Sessões ordinárias sem presença nem justificativa" />
        <StatCard label="Faltas justificadas" value={formatNumber(totalFaltasJustificadas)} helper="Justificativas protocoladas no mandato atual" />
      </Box>

      <Surface component="section" aria-label="Lista de vereadores" sx={{ mb: 3 }}>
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
            <Typography component="h2" sx={{ m: 0, fontSize: '1.25rem', fontWeight: 800 }}>
              Quem são os vereadores
            </Typography>
            <Typography component="p" sx={{ m: 0, mt: 0.5, color: 'var(--surface-muted)', fontSize: '0.88rem' }}>
              {formatNumber(filtered.length)} de {formatNumber(vereadores.length)} vereadores
              encontrados. Abra o perfil para ver faltas justificadas e
              injustificadas, votações, projetos, aprovações e leis orgânicas
              com filtro por ano e mês.
            </Typography>
          </Box>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              border: '1px solid var(--surface-border)',
              borderRadius: 2,
              px: 1.5,
              minWidth: { xs: '100%', md: 300 },
              bgcolor: 'var(--page-bg)',
            }}
          >
            <InputBase
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              placeholder="Filtrar por nome..."
              slotProps={{ input: { 'aria-label': 'Filtrar vereadores por nome' } }}
              sx={{ py: 1, fontSize: '0.9rem', color: 'var(--surface-fg)' }}
              fullWidth
            />
          </Box>
        </Box>

        {filtered.length === 0 ? (
          <EmptyState>Nenhum vereador encontrado com o filtro informado.</EmptyState>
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
                  sm: 'repeat(2, minmax(0, 1fr))',
                  lg: 'repeat(3, minmax(0, 1fr))',
                  xl: 'repeat(4, minmax(0, 1fr))',
                },
                alignItems: 'stretch',
              }}
            >
              {pagination.pageItems.map((vereador) => (
                <Box
                  component="li"
                  key={vereador.id}
                  sx={{ display: 'flex', minWidth: 0, height: '100%' }}
                >
                  <Surface component="article" sx={CARD_SX}>
                    <Box
                      component="a"
                      href={`#/camara/${vereador.id}`}
                      sx={{
                        display: 'flex',
                        flexDirection: 'column',
                        flex: 1,
                        gap: 1.25,
                        color: 'inherit',
                        textDecoration: 'none',
                        borderRadius: 1,
                        '&:focus-visible': { outline: '2px solid var(--focus-ring)', outlineOffset: 2 },
                        '&:hover .vereador-card-cta': { textDecoration: 'underline' },
                      }}
                    >
                      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5, minWidth: 0 }}>
                        <VereadorPhoto nome={vereador.nome} foto={vereador.foto} variant="card" />
                        <Box sx={{ minWidth: 0, flex: 1 }}>
                          <Typography component="h3" sx={{ m: 0, fontSize: '1.08rem', fontWeight: 800 }}>
                            {vereador.nome}
                          </Typography>
                          {vereador.nomeCompleto && vereador.nomeCompleto !== vereador.nome && (
                            <Typography component="p" sx={{ m: 0, mt: 0.25, color: 'var(--surface-muted)', fontSize: '0.84rem' }}>
                              {vereador.nomeCompleto}
                            </Typography>
                          )}
                          {vereador.posicaoRanking !== null &&
                            vereador.posicaoRanking !== undefined &&
                            vereador.metricas && (
                              <Box sx={{ mt: 0.75 }}>
                                <Pill tone={vereador.posicaoRanking <= 3 ? 'positive' : 'info'}>
                                  {vereador.posicaoRanking}º no ranking estimado •{' '}
                                  {formatScore(vereador.metricas.pontuacao)} pts
                                </Pill>
                              </Box>
                            )}
                        </Box>
                      </Box>
                      <Box
                        component="dl"
                        sx={{
                          m: 0,
                          display: 'grid',
                          gap: 1,
                          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                          borderTop: '1px solid var(--surface-border)',
                          pt: 1.25,
                        }}
                      >
                        {[
                          { Icon: FactCheckIcon, label: 'Presenças', value: vereador.presencasTotal },
                          {
                            Icon: EventBusyIcon,
                            label: 'Faltas just.',
                            value:
                              vereador.metricas?.faltasJustificadas ??
                              vereador.ausenciasTotal,
                          },
                          {
                            Icon: ReportProblemIcon,
                            label: 'Faltas injust.',
                            value: vereador.metricas?.faltasInjustificadas ?? 0,
                          },
                          {
                            Icon: HowToVoteIcon,
                            label: 'Votações',
                            value: vereador.metricas?.votacoes ?? vereador.votosTotal,
                          },
                          {
                            Icon: DescriptionIcon,
                            label: 'Projetos',
                            value:
                              vereador.metricas?.projetosApresentados ??
                              vereador.projetosTotal +
                                (vereador.leisOrganicasTotal ??
                                  vereador.leisOrganicas?.length ??
                                  0),
                          },
                          {
                            Icon: CheckCircleIcon,
                            label: 'Aprovados',
                            value: vereador.metricas?.projetosAprovados ?? 0,
                          },
                        ].map(({ Icon, label, value }) => (
                          <Box key={label} sx={{ minWidth: 0 }}>
                            <Typography
                              component="dt"
                              sx={{ m: 0, display: 'flex', alignItems: 'center', gap: 0.5, color: 'var(--surface-muted)', fontSize: '0.72rem', fontWeight: 700 }}
                            >
                              <Icon sx={{ fontSize: 15 }} aria-hidden="true" />
                              {label}
                            </Typography>
                            <Typography component="dd" sx={{ m: 0, mt: 0.25, fontSize: '1.05rem', fontWeight: 800 }}>
                              {formatNumber(value)}
                            </Typography>
                          </Box>
                        ))}
                      </Box>
                      {vereador.email && (
                        <Typography
                          component="span"
                          sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, color: 'var(--surface-muted)', fontSize: '0.78rem', overflowWrap: 'anywhere' }}
                        >
                          <EmailIcon sx={{ fontSize: 15 }} aria-hidden="true" />
                          {vereador.email}
                        </Typography>
                      )}
                      <Box
                        sx={{
                          mt: 'auto',
                          pt: 1,
                          display: 'flex',
                          alignItems: 'center',
                          gap: 0.75,
                          color: 'var(--brand-blue, #0b5597)',
                          fontWeight: 800,
                          fontSize: '0.86rem',
                        }}
                      >
                        <Box component="span" className="vereador-card-cta">
                          Ver perfil completo
                        </Box>
                        <ArrowForwardIcon sx={{ fontSize: 17 }} aria-hidden="true" />
                      </Box>
                    </Box>
                  </Surface>
                </Box>
              ))}
            </Box>
            <PaginationControls
              page={pagination.page}
              pageCount={pagination.pageCount}
              total={pagination.total}
              start={pagination.start}
              end={pagination.end}
              onPageChange={pagination.setPage}
              itemLabel="vereadores"
              ariaLabel="Paginação de vereadores"
            />
          </>
        )}
      </Surface>
    </PageContainer>
  );
}

export default CamaraPage;
