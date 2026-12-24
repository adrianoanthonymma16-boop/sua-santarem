import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import CampaignIcon from '@mui/icons-material/Campaign';
import GavelIcon from '@mui/icons-material/Gavel';
import GroupsIcon from '@mui/icons-material/Groups';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import PaidIcon from '@mui/icons-material/Paid';
import {
  ExternalLink,
  PageContainer,
  Pill,
  StatCard,
  Surface,
} from '../components/Page';
import { formatBRL, formatCompactBRL, formatNumber, formatTimestamp } from '../lib/format';
import { useMvp } from '../lib/mvp';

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

function HomePage() {
  const { state: vereadoresState } = useMvp('vereadores');
  const { state: gastosAnuaisState } = useMvp('gastos-anuais');
  const { state: gastosState } = useMvp('gastos');
  const { state: licitacoesState } = useMvp('licitacoes');
  const { state: prefeitoState } = useMvp('prefeito');

  const vereadores =
    vereadoresState.status === 'success' ? vereadoresState.data : null;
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
              Presenças, faltas com justificativas, votações nominais, projetos
              de lei e leis orgânicas de cada vereador da legislatura atual, com
              filtro por ano e mês.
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
          Os snapshots são sincronizados a partir da API do SAPL da Câmara
          Municipal (<ExternalLink href="https://sapl.santarem.pa.leg.br/api/">sapl.santarem.pa.leg.br</ExternalLink>) e da
          API do Portal da Transparência da Prefeitura
          (<ExternalLink href="https://transparencia.santarem.pa.gov.br/base-de-dados-abertos">transparencia.santarem.pa.gov.br</ExternalLink>).
          Requisições aos provedores são limitadas por minuto e os resultados
          ficam em cache no Redis e no PostgreSQL.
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
