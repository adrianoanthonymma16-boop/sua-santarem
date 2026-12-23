import { useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import InputBase from '@mui/material/InputBase';
import Typography from '@mui/material/Typography';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import EmailIcon from '@mui/icons-material/Email';
import EventBusyIcon from '@mui/icons-material/EventBusy';
import FactCheckIcon from '@mui/icons-material/FactCheck';
import HowToVoteIcon from '@mui/icons-material/HowToVote';
import DescriptionIcon from '@mui/icons-material/Description';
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
import {
  formatDate,
  formatDateTime,
  formatNumber,
  normalizeText,
} from '../lib/format';
import { useMvp, type Vereador } from '../lib/mvp';

const CARD_SX = {
  display: 'flex',
  flexDirection: 'column',
  gap: 1,
  height: '100%',
  textDecoration: 'none',
  color: 'inherit',
  transitionProperty: 'border-color, box-shadow',
  '&:hover': {
    borderColor: 'var(--brand-blue, #0b5597)',
    boxShadow: '0 12px 28px rgba(3, 24, 38, 0.12)',
  },
} as const;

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

function VereadorDetail({ vereador }: { vereador: Vereador }) {
  const [tab, setTab] = useState<'faltas' | 'votacoes' | 'projetos'>('faltas');
  const voteEntries = Object.entries(vereador.votosPorTipo ?? {}).sort(
    (a, b) => b[1] - a[1],
  );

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
        </Box>
      </PageHeader>

      <Box
        sx={{
          display: 'grid',
          gap: 2,
          gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(4, 1fr)' },
          mb: 3,
        }}
      >
        <StatCard
          label="Presenças registradas"
          value={formatNumber(vereador.presencasTotal)}
          helper="Registros de presença em sessões plenárias"
        />
        <StatCard
          label="Faltas / ausências"
          value={formatNumber(vereador.ausenciasTotal)}
          helper="Justificativas de ausência protocoladas"
        />
        <StatCard
          label="Votações nominais"
          value={formatNumber(vereador.votosTotal)}
          helper="Votos registrados no SAPL"
        />
        <StatCard
          label="Projetos de lei"
          value={formatNumber(vereador.projetosTotal)}
          helper="Projetos apresentados no mandato atual"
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
                ['faltas', `Faltas (${vereador.ausenciasTotal})`],
                ['votacoes', `Votações (${vereador.votosTotal})`],
                ['projetos', `Projetos (${vereador.projetosTotal})`],
              ] as const
            ).map(([key, label]) => (
              <Button
                key={key}
                role="tab"
                aria-selected={tab === key}
                onClick={() => setTab(key)}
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

          {tab === 'faltas' && (
            <Box role="tabpanel" aria-label="Faltas e justificativas">
              <SectionHeading
                title="Faltas e justificativas de ausência"
                subtitle={
                  vereador.ausenciasTotal > vereador.ausenciasRecentes.length
                    ? `Exibindo as ${vereador.ausenciasRecentes.length} mais recentes de ${vereador.ausenciasTotal} registros.`
                    : 'Registros disponíveis na API do SAPL.'
                }
              />
              {vereador.ausenciasRecentes.length === 0 ? (
                <EmptyState>Nenhuma justificativa de ausência registrada para este vereador.</EmptyState>
              ) : (
                <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0, display: 'grid', gap: 1.5 }}>
                  {vereador.ausenciasRecentes.map((absence, index) => (
                    <Box
                      component="li"
                      key={`${absence.data}-${absence.hora}-${index}`}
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
                          <ExternalLink href={absence.anexo}>Abrir justificativa (PDF)</ExternalLink>
                        ) : (
                          <Pill>Sem anexo disponível</Pill>
                        )}
                      </Box>
                      {absence.observacao && (
                        <Typography
                          component="p"
                          sx={{ m: 0, mt: 1, color: 'var(--surface-muted)', fontSize: '0.9rem', lineHeight: 1.55 }}
                        >
                          {absence.observacao}
                        </Typography>
                      )}
                    </Box>
                  ))}
                </Box>
              )}
            </Box>
          )}

          {tab === 'votacoes' && (
            <Box role="tabpanel" aria-label="Votações">
              <SectionHeading
                title="Votos registrados"
                subtitle={
                  vereador.votosTotal > vereador.votosRecentes.length
                    ? `Exibindo os ${vereador.votosRecentes.length} votos mais recentes de ${vereador.votosTotal}.`
                    : 'Votos nominais registrados no SAPL.'
                }
              />
              {voteEntries.length > 0 && (
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 2 }}>
                  {voteEntries.map(([vote, total]) => (
                    <Pill key={vote} tone={voteTone(vote)}>
                      {vote}: {formatNumber(total)}
                    </Pill>
                  ))}
                </Box>
              )}
              {vereador.votosRecentes.length === 0 ? (
                <EmptyState>Nenhuma votação nominal registrada para este vereador.</EmptyState>
              ) : (
                <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0, display: 'grid', gap: 1.5 }}>
                  {vereador.votosRecentes.map((vote, index) => (
                    <Box
                      component="li"
                      key={`${vote.dataHora}-${index}`}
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
                        <Typography component="span" sx={{ color: 'var(--surface-muted)', fontSize: '0.82rem' }}>
                          {formatDateTime(vote.dataHora)}
                        </Typography>
                      </Box>
                      <Typography component="p" sx={{ m: 0, fontSize: '0.9rem', lineHeight: 1.55 }}>
                        {vote.descricao}
                      </Typography>
                    </Box>
                  ))}
                </Box>
              )}
            </Box>
          )}

          {tab === 'projetos' && (
            <Box role="tabpanel" aria-label="Projetos de lei">
              <SectionHeading
                title="Projetos de lei apresentados"
                subtitle={
                  vereador.projetosTotal > vereador.projetos.length
                    ? `Exibindo os ${vereador.projetos.length} projetos mais recentes de ${vereador.projetosTotal}.`
                    : 'Projetos de lei ordinária e complementar de autoria do vereador no mandato atual.'
                }
              />
              {vereador.projetos.length === 0 ? (
                <EmptyState>Nenhum projeto de lei de autoria deste vereador foi encontrado no mandato atual.</EmptyState>
              ) : (
                <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0, display: 'grid', gap: 1.5 }}>
                  {vereador.projetos.map((project) => (
                    <Box
                      component="li"
                      key={project.id}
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
                        sx={{ m: 0, fontSize: '0.9rem', lineHeight: 1.6, whiteSpace: 'pre-line' }}
                      >
                        {project.ementa || 'Ementa não informada pela Câmara.'}
                      </Typography>
                    </Box>
                  ))}
                </Box>
              )}
            </Box>
          )}
        </Surface>

        <Surface component="aside" aria-label="Dados de contato e mandato">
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
                Presenças x ausências
              </Typography>
              <Typography component="dd" sx={{ m: 0, mt: 0.25, fontSize: '0.9rem' }}>
                {countLabel(vereador.presencasTotal, 'presença', 'presenças')} e{' '}
                {countLabel(vereador.ausenciasTotal, 'ausência', 'ausências')}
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
            Não encontramos um vereador com o identificador informado no snapshot
            atual da Câmara.{' '}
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
        <VereadorDetail vereador={vereador} />
      </PageContainer>
    );
  }

  const totalProjetos = vereadores.reduce((sum, item) => sum + item.projetosTotal, 0);
  const totalVotos = vereadores.reduce((sum, item) => sum + item.votosTotal, 0);
  const totalAusencias = vereadores.reduce((sum, item) => sum + item.ausenciasTotal, 0);

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Câmara Municipal"
        title="Vereadores de Santarém"
        description={`Legislatura ${state.data.legislatura}. Presenças, faltas com justificativas, votações nominais e projetos de lei apresentados, conforme os registros públicos do SAPL.`}
        updatedAt={state.data.atualizadoEm}
      />

      <Box
        sx={{
          display: 'grid',
          gap: 2,
          gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(4, 1fr)' },
          mb: 3,
        }}
      >
        <StatCard label="Vereadores" value={formatNumber(state.data.total)} helper="Mandatos ativos na legislatura" />
        <StatCard label="Projetos de lei" value={formatNumber(totalProjetos)} helper="Autoria no mandato atual" />
        <StatCard label="Votações nominais" value={formatNumber(totalVotos)} helper="Total de votos registrados" />
        <StatCard label="Faltas justificadas" value={formatNumber(totalAusencias)} helper="Justificativas protocoladas" />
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
              {formatNumber(filtered.length)} de {formatNumber(vereadores.length)} vereadores exibidos. Clique para ver faltas, votações e projetos.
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
          <Box
            component="ul"
            sx={{
              listStyle: 'none',
              p: 0,
              m: 0,
              display: 'grid',
              gap: 2,
              gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' },
            }}
          >
            {filtered.map((vereador) => (
              <Box component="li" key={vereador.id} sx={{ display: 'flex' }}>
                <Surface component="article" sx={CARD_SX}>
                  <Box
                    component="a"
                    href={`#/camara/${vereador.id}`}
                    sx={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 1.25,
                      color: 'inherit',
                      textDecoration: 'none',
                      borderRadius: 1,
                      '&:focus-visible': { outline: '2px solid var(--focus-ring)', outlineOffset: 2 },
                    }}
                  >
                    <Box>
                      <Typography component="h3" sx={{ m: 0, fontSize: '1.08rem', fontWeight: 800 }}>
                        {vereador.nome}
                      </Typography>
                      {vereador.nomeCompleto && vereador.nomeCompleto !== vereador.nome && (
                        <Typography component="p" sx={{ m: 0, mt: 0.25, color: 'var(--surface-muted)', fontSize: '0.84rem' }}>
                          {vereador.nomeCompleto}
                        </Typography>
                      )}
                    </Box>
                    <Box
                      component="dl"
                      sx={{
                        m: 0,
                        display: 'grid',
                        gap: 1,
                        gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
                        borderTop: '1px solid var(--surface-border)',
                        pt: 1.25,
                      }}
                    >
                      {[
                        { Icon: FactCheckIcon, label: 'Presenças', value: vereador.presencasTotal },
                        { Icon: EventBusyIcon, label: 'Faltas', value: vereador.ausenciasTotal },
                        { Icon: HowToVoteIcon, label: 'Votos', value: vereador.votosTotal },
                        { Icon: DescriptionIcon, label: 'Projetos', value: vereador.projetosTotal },
                      ].map(({ Icon, label, value }) => (
                        <Box key={label}>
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
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                      {vereador.email && (
                        <Typography
                          component="span"
                          sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, color: 'var(--surface-muted)', fontSize: '0.78rem', overflowWrap: 'anywhere' }}
                        >
                          <EmailIcon sx={{ fontSize: 15 }} aria-hidden="true" />
                          {vereador.email}
                        </Typography>
                      )}
                    </Box>
                  </Box>
                </Surface>
              </Box>
            ))}
          </Box>
        )}
      </Surface>
    </PageContainer>
  );
}

export default CamaraPage;
