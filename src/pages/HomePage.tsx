import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Skeleton from '@mui/material/Skeleton';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import CampaignIcon from '@mui/icons-material/Campaign';
import GavelIcon from '@mui/icons-material/Gavel';
import GroupsIcon from '@mui/icons-material/Groups';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import PaidIcon from '@mui/icons-material/Paid';
import {
  EmptyState,
  ErrorState,
  ExternalLink,
  PageContainer,
  Pill,
  SectionHeading,
  StatCard,
  Surface,
} from '../components/Page';
import { VereadorPhoto } from '../components/VereadorPhoto';
import {
  formatBRL,
  formatCompactBRL,
  formatNumber,
  formatScore,
  formatSignedScore,
  formatTimestamp,
} from '../lib/format';
import { useMvp, type RankingPesos } from '../lib/mvp';

const MODULE_CARD_SX = {
  height: '100%',
  display: 'flex',
  flexDirection: 'column',
  gap: 1.25,
  textDecoration: 'none',
  color: 'inherit',
  transitionProperty: 'border-color, box-shadow',
  '&:hover': {
    borderColor: 'var(--brand-blue, #0b5597)',
    boxShadow: '0 12px 28px rgba(3, 24, 38, 0.12)',
  },
} as const;

const RANKING_GRID_SX = {
  display: 'grid',
  gap: 2,
  gridTemplateColumns: {
    xs: '1fr',
    sm: 'repeat(2, minmax(0, 1fr))',
    md: 'repeat(3, minmax(0, 1fr))',
    lg: 'repeat(5, minmax(0, 1fr))',
  },
  gridAutoRows: '1fr',
} as const;

const SR_ONLY_SX = {
  position: 'absolute',
  width: '1px',
  height: '1px',
  p: 0,
  m: '-1px',
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
  border: 0,
} as const;

function weightItems(pesos: RankingPesos): Array<{ label: string; value: number }> {
  return [
    { label: 'Falta injustificada', value: pesos.faltaInjustificada },
    { label: 'Falta justificada', value: pesos.faltaJustificada },
    { label: 'Projeto apresentado', value: pesos.projetoApresentado },
    { label: 'Projeto aprovado', value: pesos.projetoAprovado },
    { label: 'Votação nominal', value: pesos.votacao },
  ];
}

function RankingSkeleton() {
  const reduceMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const animation = reduceMotion ? false : 'wave';
  const boneSx = {
    bgcolor: 'color-mix(in srgb, var(--surface-muted) 18%, transparent)',
  } as const;

  return (
    <Box role="status" aria-live="polite" aria-busy="true">
      <Typography component="span" sx={SR_ONLY_SX}>
        Carregando o ranking estimado dos vereadores…
      </Typography>
      <Box aria-hidden="true" sx={RANKING_GRID_SX}>
        {Array.from({ length: 5 }, (_, index) => (
          <Box
            key={index}
            sx={{
              bgcolor: 'var(--surface)',
              border: '1px solid var(--surface-border)',
              borderRadius: 3,
              p: { xs: 1.75, md: 2 },
              boxShadow: '0 8px 24px rgba(3, 24, 38, 0.06)',
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
              <Skeleton variant="circular" animation={animation} width={36} height={36} sx={boneSx} />
              <Skeleton variant="rounded" animation={animation} width={72} height={30} sx={boneSx} />
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5 }}>
              <Skeleton
                variant="rounded"
                animation={animation}
                width={64}
                height={80}
                sx={{ ...boneSx, borderRadius: 2 }}
              />
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Skeleton variant="text" animation={animation} width="92%" sx={boneSx} />
                <Skeleton variant="text" animation={animation} width="68%" sx={boneSx} />
              </Box>
            </Box>
            <Skeleton
              variant="rounded"
              animation={animation}
              width="100%"
              height={102}
              sx={{ ...boneSx, borderRadius: 2 }}
            />
            <Skeleton variant="text" animation={animation} width="52%" sx={{ ...boneSx, mt: 1 }} />
          </Box>
        ))}
      </Box>
    </Box>
  );
}

function HomePage() {
  const { state: vereadoresState, retry: retryVereadores } = useMvp('vereadores');
  const { state: gastosAnuaisState } = useMvp('gastos-anuais');
  const { state: gastosState } = useMvp('gastos');
  const { state: licitacoesState } = useMvp('licitacoes');
  const { state: prefeitoState } = useMvp('prefeito');

  const vereadores =
    vereadoresState.status === 'success' ? vereadoresState.data : null;
  const top5 =
    vereadoresState.status === 'success'
      ? (vereadoresState.data.ranking ?? []).slice(0, 5)
      : [];
  const rankingPesos =
    vereadoresState.status === 'success'
      ? vereadoresState.data.rankingPesos
      : undefined;
  const rankingMetodologia =
    vereadoresState.status === 'success'
      ? vereadoresState.data.rankingMetodologia
      : undefined;
  const rankingAtualizadoEm =
    vereadoresState.status === 'success'
      ? (vereadoresState.data.rankingAtualizadoEm ?? vereadoresState.data.atualizadoEm)
      : undefined;
  const anuais =
    gastosAnuaisState.status === 'success' ? gastosAnuaisState.data : null;
  const gastos = gastosState.status === 'success' ? gastosState.data : null;
  const licitacoes =
    licitacoesState.status === 'success' ? licitacoesState.data : null;
  const prefeito =
    prefeitoState.status === 'success' ? prefeitoState.data : null;

  const latestYear = anuais?.anos.at(-1);
  const previousYear = anuais?.anos.at(-2);

  return (
    <PageContainer>
      <Box
        component="section"
        aria-labelledby="home-title"
        sx={{
          position: 'relative',
          overflow: 'hidden',
          borderRadius: 4,
          p: { xs: 3, md: 5 },
          mb: { xs: 3, md: 4 },
          background:
            'linear-gradient(135deg, var(--header-bg) 0%, var(--header-bg-deep) 100%)',
          color: 'var(--header-fg)',
          boxShadow: '0 18px 40px rgba(3, 24, 38, 0.18)',
        }}
      >
        <Box sx={{ maxWidth: 820 }}>
          <Typography
            component="p"
            sx={{
              m: 0,
              mb: 1,
              color: 'var(--accent)',
              fontSize: '0.78rem',
              fontWeight: 800,
              letterSpacing: '0.16em',
              textTransform: 'uppercase',
            }}
          >
            Dados públicos verificáveis
          </Typography>
          <Typography
            id="home-title"
            component="h1"
            sx={{
              m: 0,
              fontSize: { xs: '1.9rem', md: '3rem' },
              lineHeight: 1.08,
              fontWeight: 800,
              letterSpacing: '-0.025em',
            }}
          >
            Acompanhe Santarém com dados oficiais da Câmara e da Prefeitura
          </Typography>
          <Typography
            component="p"
            sx={{
              mt: 2,
              mb: 0,
              color: 'var(--header-muted)',
              fontSize: { xs: '0.98rem', md: '1.1rem' },
              lineHeight: 1.6,
              maxWidth: 720,
            }}
          >
            Vereadores, leis e projetos do Município, Prefeitura, gastos com
            comprovantes, licitações e contratos reunidos a partir das APIs
            públicas da Câmara Municipal e do Portal da Transparência de
            Santarém.
          </Typography>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, mt: 3 }}>
            <Button
              component="a"
              href="#/camara"
              variant="contained"
              endIcon={<ArrowForwardIcon />}
              sx={{
                bgcolor: 'var(--accent)',
                color: 'var(--accent-fg)',
                fontWeight: 800,
                textTransform: 'none',
                '&:hover': { bgcolor: 'var(--accent-hover)' },
              }}
            >
              Ver vereadores
            </Button>
            <Button
              component="a"
              href="#/gastos"
              variant="outlined"
              endIcon={<ArrowForwardIcon />}
              sx={{
                color: 'var(--header-fg)',
                borderColor: 'var(--header-border)',
                fontWeight: 700,
                textTransform: 'none',
                '&:hover': { borderColor: 'var(--accent)', bgcolor: 'var(--header-panel)' },
              }}
            >
              Gastos e comparação anual
            </Button>
          </Box>
        </Box>
      </Box>

      <Box
        component="section"
        aria-label="Resumo dos dados"
        sx={{
          display: 'grid',
          gap: 2,
          gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(4, 1fr)' },
          mb: { xs: 3, md: 4 },
        }}
      >
        <StatCard
          label="Vereadores na legislatura"
          value={vereadores ? formatNumber(vereadores.total) : '…'}
          helper={vereadores ? vereadores.legislatura : 'Consultando a Câmara…'}
        />
        <StatCard
          label={`Gasto pago em ${latestYear?.year ?? '…'}`}
          value={latestYear ? formatCompactBRL(latestYear.paid) : '…'}
          helper={
            latestYear && previousYear
              ? `Variação de ${latestYear.diffPercent === null ? '—' : `${latestYear.diffPercent.toFixed(2).replace('.', ',')}%`} frente a ${previousYear.year}`
              : 'Consultando o Portal da Transparência…'
          }
        />
        <StatCard
          label="Licitações e contratos"
          value={
            licitacoes
              ? `${formatNumber(licitacoes.licitacoes.length)} / ${formatNumber(licitacoes.contratos.length)}`
              : '…'
          }
          helper="Licitações publicadas e contratos listados"
        />
        <StatCard
          label="Comprovantes disponíveis"
          value={gastos ? formatNumber(gastos.comprovantes.length) : '…'}
          helper={
            gastos
              ? `${gastos.mes}/${gastos.ano} • ordens de pagamento em PDF`
              : 'Consultando comprovantes oficiais…'
          }
        />
      </Box>

      <Surface
        component="section"
        aria-labelledby="ranking-title"
        sx={{ mb: { xs: 3, md: 4 } }}
      >
        <SectionHeading
          id="ranking-title"
          title="Top 5 vereadores — ranking estimado"
          subtitle="Pontuação calculada com dados oficiais do mandato atual: faltas injustificadas e justificadas, votações nominais, projetos apresentados e projetos aprovados."
          action={
            <Button
              component="a"
              href="#/camara"
              endIcon={<ArrowForwardIcon />}
              sx={{ textTransform: 'none', fontWeight: 800, flexShrink: 0 }}
            >
              Ver todos os vereadores
            </Button>
          }
        />

        {vereadoresState.status === 'loading' && <RankingSkeleton />}

        {vereadoresState.status === 'error' && (
          <ErrorState
            message={vereadoresState.message}
            onRetry={retryVereadores}
          />
        )}

        {vereadoresState.status === 'success' && top5.length === 0 && (
          <EmptyState>
            O ranking estimado ainda não está disponível neste snapshot. Ele é
            recalculado a cada sincronização semanal com os dados oficiais do
            SAPL. Enquanto isso, consulte a lista completa em{' '}
            <Box component="a" href="#/camara" sx={{ fontWeight: 700 }}>
              Câmara e vereadores
            </Box>
            .
          </EmptyState>
        )}

        {vereadoresState.status === 'success' && top5.length > 0 && (
          <>
            <Box component="ol" sx={{ ...RANKING_GRID_SX, listStyle: 'none', p: 0, m: 0 }}>
              {top5.map((item) => (
                <Box
                  component="li"
                  key={item.vereadorId}
                  sx={{ display: 'flex', minWidth: 0, height: '100%' }}
                >
                  <Surface
                    component="article"
                    sx={{
                      width: '100%',
                      height: '100%',
                      p: { xs: 1.75, md: 2 },
                      transitionProperty: 'border-color, box-shadow',
                      '&:hover': {
                        borderColor: 'var(--brand-blue, #0b5597)',
                        boxShadow: '0 12px 28px rgba(3, 24, 38, 0.12)',
                      },
                    }}
                  >
                    <Box
                      component="a"
                      href={`#/camara/${item.vereadorId}`}
                      sx={{
                        display: 'flex',
                        flexDirection: 'column',
                        flex: 1,
                        height: '100%',
                        gap: 1.25,
                        color: 'inherit',
                        textDecoration: 'none',
                        borderRadius: 1,
                        '&:focus-visible': {
                          outline: '2px solid var(--focus-ring)',
                          outlineOffset: 2,
                        },
                        '&:hover .ranking-card-name': { textDecoration: 'underline' },
                      }}
                    >
                      <Box
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 1,
                        }}
                      >
                        <Box
                          component="span"
                          aria-label={`${item.posicao}º lugar`}
                          sx={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            minWidth: 36,
                            height: 36,
                            px: 1,
                            borderRadius: '999px',
                            fontWeight: 900,
                            fontSize: '0.95rem',
                            fontVariantNumeric: 'tabular-nums',
                            bgcolor:
                              item.posicao === 1
                                ? 'var(--accent)'
                                : 'var(--tone-info-bg)',
                            color:
                              item.posicao === 1
                                ? 'var(--accent-fg)'
                                : 'var(--tone-info-fg)',
                          }}
                        >
                          {item.posicao}º
                        </Box>
                        <Box sx={{ textAlign: 'right' }}>
                          <Typography
                            component="span"
                            sx={{
                              display: 'block',
                              fontSize: '1.35rem',
                              fontWeight: 900,
                              lineHeight: 1.1,
                              fontVariantNumeric: 'tabular-nums',
                            }}
                          >
                            {formatScore(item.pontuacao)}
                          </Typography>
                          <Typography
                            component="span"
                            sx={{
                              display: 'block',
                              color: 'var(--surface-muted)',
                              fontSize: '0.64rem',
                              fontWeight: 700,
                              letterSpacing: '0.04em',
                              textTransform: 'uppercase',
                            }}
                          >
                            pontos estimados
                          </Typography>
                        </Box>
                      </Box>

                      <Box
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 1.5,
                          minWidth: 0,
                        }}
                      >
                        <VereadorPhoto
                          nome={item.nome}
                          foto={item.foto}
                          variant="ranking"
                        />
                        <Box sx={{ minWidth: 0, flex: 1 }}>
                          <Typography
                            component="h3"
                            className="ranking-card-name"
                            sx={{
                              m: 0,
                              fontSize: '1rem',
                              fontWeight: 800,
                              lineHeight: 1.25,
                            }}
                          >
                            {item.nome}
                          </Typography>
                        </Box>
                      </Box>

                      <Box
                        component="dl"
                        sx={{
                          m: 0,
                          display: 'grid',
                          gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                          gap: 1,
                          borderTop: '1px solid var(--surface-border)',
                          pt: 1.25,
                        }}
                      >
                        {[
                          { label: 'Presenças', value: item.presencasTotal },
                          { label: 'Faltas injust.', value: item.metricas.faltasInjustificadas },
                          { label: 'Faltas just.', value: item.metricas.faltasJustificadas },
                          { label: 'Votações', value: item.metricas.votacoes },
                          { label: 'Projetos', value: item.metricas.projetosApresentados },
                          { label: 'Aprovados', value: item.metricas.projetosAprovados },
                        ].map(({ label, value }) => (
                          <Box key={label} sx={{ minWidth: 0 }}>
                            <Typography
                              component="dt"
                              sx={{
                                m: 0,
                                color: 'var(--surface-muted)',
                                fontSize: '0.7rem',
                                fontWeight: 700,
                              }}
                            >
                              {label}
                            </Typography>
                            <Typography
                              component="dd"
                              sx={{
                                m: 0,
                                mt: 0.25,
                                fontSize: '1rem',
                                fontWeight: 800,
                                fontVariantNumeric: 'tabular-nums',
                              }}
                            >
                              {formatNumber(value)}
                            </Typography>
                          </Box>
                        ))}
                      </Box>

                      <Box
                        sx={{
                          mt: 'auto',
                          pt: 0.5,
                          display: 'flex',
                          alignItems: 'center',
                          gap: 0.5,
                          color: 'var(--brand-blue, #0b5597)',
                          fontWeight: 800,
                          fontSize: '0.82rem',
                        }}
                      >
                        <Box component="span" className="ranking-card-name">
                          Ver perfil
                        </Box>
                        <ArrowForwardIcon sx={{ fontSize: 16 }} aria-hidden="true" />
                      </Box>
                    </Box>
                  </Surface>
                </Box>
              ))}
            </Box>

            {rankingPesos && (
              <Box
                sx={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  gap: 1,
                  mt: 2,
                }}
              >
                <Typography
                  component="span"
                  sx={{ color: 'var(--surface-muted)', fontSize: '0.78rem', fontWeight: 700 }}
                >
                  Pesos da estimativa:
                </Typography>
                {weightItems(rankingPesos).map(({ label, value }) => (
                  <Pill key={label} tone={value < 0 ? 'negative' : 'info'}>
                    {label}: {formatSignedScore(value)}
                  </Pill>
                ))}
              </Box>
            )}

            <Typography
              component="p"
              sx={{
                m: 0,
                mt: 1.5,
                color: 'var(--surface-muted)',
                fontSize: '0.82rem',
                lineHeight: 1.6,
              }}
            >
              {rankingMetodologia ??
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
            <Typography
              component="p"
              sx={{ m: 0, mt: 1, color: 'var(--surface-muted)', fontSize: '0.76rem' }}
            >
              Ranking recalculado em {formatTimestamp(rankingAtualizadoEm)} a cada
              sincronização semanal.
            </Typography>
          </>
        )}
      </Surface>

      <Box
        component="section"
        aria-labelledby="modules-title"
        sx={{ mb: { xs: 3, md: 4 } }}
      >
        <Typography
          id="modules-title"
          component="h2"
          sx={{ m: 0, mb: 2, fontSize: { xs: '1.3rem', md: '1.6rem' }, fontWeight: 800 }}
        >
          O que você pode consultar no portal
        </Typography>
        <Box
          sx={{
            display: 'grid',
            gap: 2,
            gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' },
          }}
        >
          <Surface component="article" sx={MODULE_CARD_SX}>
            <GroupsIcon sx={{ fontSize: 34, color: 'var(--brand-blue, #0b5597)' }} />
            <Typography component="h3" sx={{ m: 0, fontSize: '1.2rem', fontWeight: 800 }}>
              Câmara e vereadores
            </Typography>
            <Typography component="p" sx={{ m: 0, color: 'var(--surface-muted)', lineHeight: 1.6 }}>
              Presenças, faltas justificadas e injustificadas, votações nominais, projetos
              apresentados, aprovações e leis orgânicas de cada vereador da
              legislatura atual, com filtro por ano e mês e um ranking estimado
              recalculado a cada sincronização.
            </Typography>
            <Box sx={{ mt: 'auto', pt: 1 }}>
              <Button
                component="a"
                href="#/camara"
                endIcon={<ArrowForwardIcon />}
                sx={{ textTransform: 'none', fontWeight: 800 }}
              >
                Abrir Câmara
              </Button>
            </Box>
          </Surface>

          <Surface component="article" sx={MODULE_CARD_SX}>
            <MenuBookIcon sx={{ fontSize: 34, color: 'var(--brand-blue, #0b5597)' }} />
            <Typography component="h3" sx={{ m: 0, fontSize: '1.2rem', fontWeight: 800 }}>
              Leis do Município
            </Typography>
            <Typography component="p" sx={{ m: 0, color: 'var(--surface-muted)', lineHeight: 1.6 }}>
              Dossiê das leis e normas municipais e dos projetos apresentados,
              com busca por nome, número ou sigla, filtros por tema, ano, tipo e
              situação, e links para os textos oficiais do SAPL.
            </Typography>
            <Box sx={{ mt: 'auto', pt: 1 }}>
              <Button
                component="a"
                href="#/leis"
                endIcon={<ArrowForwardIcon />}
                sx={{ textTransform: 'none', fontWeight: 800 }}
              >
                Abrir Leis do Município
              </Button>
            </Box>
          </Surface>

          <Surface component="article" sx={MODULE_CARD_SX}>
            <CampaignIcon sx={{ fontSize: 34, color: 'var(--brand-blue, #0b5597)' }} />
            <Typography component="h3" sx={{ m: 0, fontSize: '1.2rem', fontWeight: 800 }}>
              Prefeito e autoridades
            </Typography>
            <Typography component="p" sx={{ m: 0, color: 'var(--surface-muted)', lineHeight: 1.6 }}>
              Documentos oficiais de estrutura organizacional e o status real da
              agenda do prefeito na API da Prefeitura.
            </Typography>
            <Box sx={{ mt: 'auto', pt: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
              <Button
                component="a"
                href="#/prefeito"
                endIcon={<ArrowForwardIcon />}
                sx={{ textTransform: 'none', fontWeight: 800 }}
              >
                Abrir Prefeitura
              </Button>
              {prefeito && (
                <Pill tone={prefeito.agendaDisponivel ? 'positive' : 'neutral'}>
                  {prefeito.agendaDisponivel ? 'Agenda disponível' : 'Agenda indisponível na API'}
                </Pill>
              )}
            </Box>
          </Surface>

          <Surface component="article" sx={MODULE_CARD_SX}>
            <PaidIcon sx={{ fontSize: 34, color: 'var(--brand-blue, #0b5597)' }} />
            <Typography component="h3" sx={{ m: 0, fontSize: '1.2rem', fontWeight: 800 }}>
              Gastos, estimativa anual e comprovantes
            </Typography>
            <Typography component="p" sx={{ m: 0, color: 'var(--surface-muted)', lineHeight: 1.6 }}>
              Totais pagos, empenhados e liquidados por ano, diferença entre os
              exercícios, unidades que mais gastam e PDFs de comprovantes.
            </Typography>
            <Box sx={{ mt: 'auto', pt: 1 }}>
              <Button
                component="a"
                href="#/gastos"
                endIcon={<ArrowForwardIcon />}
                sx={{ textTransform: 'none', fontWeight: 800 }}
              >
                Abrir Gastos
              </Button>
            </Box>
          </Surface>

          <Surface component="article" sx={MODULE_CARD_SX}>
            <GavelIcon sx={{ fontSize: 34, color: 'var(--brand-blue, #0b5597)' }} />
            <Typography component="h3" sx={{ m: 0, fontSize: '1.2rem', fontWeight: 800 }}>
              Licitações e contratos
            </Typography>
            <Typography component="p" sx={{ m: 0, color: 'var(--surface-muted)', lineHeight: 1.6 }}>
              Processos licitatórios, anexos oficiais, contratos firmados,
              valores, favorecidos e links para os documentos em PDF.
            </Typography>
            <Box sx={{ mt: 'auto', pt: 1 }}>
              <Button
                component="a"
                href="#/licitacoes"
                endIcon={<ArrowForwardIcon />}
                sx={{ textTransform: 'none', fontWeight: 800 }}
              >
                Abrir Licitações
              </Button>
            </Box>
          </Surface>
        </Box>
      </Box>

      <Surface component="section">
        <Typography component="h2" sx={{ m: 0, mb: 1, fontSize: '1.2rem', fontWeight: 800 }}>
          Fontes oficiais e atualização
        </Typography>
        <Typography component="p" sx={{ m: 0, color: 'var(--surface-muted)', lineHeight: 1.65 }}>
          Os snapshots são sincronizados semanalmente a partir da API do SAPL
          da Câmara Municipal (<ExternalLink href="https://sapl.santarem.pa.leg.br/api/">sapl.santarem.pa.leg.br</ExternalLink>) e da
          API do Portal da Transparência da Prefeitura
          (<ExternalLink href="https://transparencia.santarem.pa.gov.br/base-de-dados-abertos">transparencia.santarem.pa.gov.br</ExternalLink>).
          Requisições aos provedores são limitadas por minuto e os resultados
          ficam em cache no Redis e no PostgreSQL. O ranking dos vereadores é
          uma estimativa própria do portal, não uma nota oficial da Câmara.
        </Typography>
        <Typography component="p" sx={{ m: 0, mt: 1.5, color: 'var(--surface-muted)', fontSize: '0.85rem' }}>
          Última sincronização dos gastos:{' '}
          {gastos ? formatTimestamp(gastos.atualizadoEm) : 'carregando…'} • Totais
          anuais: {latestYear ? formatBRL(latestYear.paid) : 'carregando…'}
        </Typography>
      </Surface>
    </PageContainer>
  );
}

export default HomePage;
