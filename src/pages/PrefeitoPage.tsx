import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import CampaignIcon from '@mui/icons-material/Campaign';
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
  Surface,
} from '../components/Page';
import { formatDate, formatNumber } from '../lib/format';
import { useMvp } from '../lib/mvp';

function PrefeitoPage() {
  const { state, retry } = useMvp('prefeito');

  if (state.status === 'loading') {
    return (
      <PageContainer>
        <PageHeader
          eyebrow="Prefeitura de Santarém"
          title="Prefeito e autoridades"
          description="Carregando os documentos oficiais e o status da agenda do prefeito."
        />
        <LoadingState />
      </PageContainer>
    );
  }

  if (state.status === 'error') {
    return (
      <PageContainer>
        <PageHeader eyebrow="Prefeitura de Santarém" title="Prefeito e autoridades" />
        <ErrorState message={state.message} onRetry={retry} />
      </PageContainer>
    );
  }

  const { agendaDisponivel, agendaObservacao, autoridades } = state.data;

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Prefeitura de Santarém"
        title="Prefeito e autoridades"
        description="Documentos oficiais da estrutura organizacional e o status da agenda do prefeito conforme a API pública do Portal da Transparência."
        updatedAt={state.data.atualizadoEm}
      />

      <Box
        sx={{
          display: 'grid',
          gap: 2,
          gridTemplateColumns: { xs: '1fr', lg: 'repeat(2, minmax(0, 1fr))' },
          alignItems: 'start',
        }}
      >
        <Surface component="section" aria-labelledby="agenda-title">
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, mb: 1.5 }}>
            <CampaignIcon sx={{ fontSize: 30, color: 'var(--brand-blue, #0b5597)' }} />
            <Box>
              <Typography id="agenda-title" component="h2" sx={{ m: 0, fontSize: '1.25rem', fontWeight: 800 }}>
                Agenda do prefeito
              </Typography>
              <Pill tone={agendaDisponivel ? 'positive' : 'neutral'}>
                {agendaDisponivel ? 'Disponível na API' : 'Indisponível na API oficial'}
              </Pill>
            </Box>
          </Box>

          {agendaDisponivel ? (
            <Typography component="p" sx={{ m: 0, color: 'var(--surface-muted)', lineHeight: 1.65 }}>
              A agenda oficial está disponível na API da Prefeitura e deve ser
              consultada diretamente no Portal da Transparência.
            </Typography>
          ) : (
            <Box
              role="status"
              sx={{
                border: '1px solid var(--surface-border)',
                borderLeft: '4px solid var(--accent)',
                borderRadius: 2,
                p: 2,
                bgcolor: 'var(--page-bg)',
              }}
            >
              <Typography component="p" sx={{ m: 0, fontWeight: 700, lineHeight: 1.6 }}>
                Não exibimos uma agenda porque a fonte oficial não a disponibiliza.
              </Typography>
              <Typography
                component="p"
                sx={{ m: 0, mt: 0.75, color: 'var(--surface-muted)', fontSize: '0.92rem', lineHeight: 1.65 }}
              >
                {agendaObservacao ||
                  'O endpoint oficial de agenda do prefeito retorna erro 404 na API do Portal da Transparência.'}
              </Typography>
              <Typography
                component="p"
                sx={{ m: 0, mt: 1.25, color: 'var(--surface-muted)', fontSize: '0.85rem', lineHeight: 1.6 }}
              >
                Para evitar qualquer informação inventada, esta seção permanece
                sem compromissos até que a Prefeitura publique os dados em uma
                fonte oficial. Consulte diretamente o{' '}
                <ExternalLink href="https://transparencia.santarem.pa.gov.br/">
                  Portal da Transparência
                </ExternalLink>
                .
              </Typography>
            </Box>
          )}
        </Surface>

        <Surface component="section" aria-labelledby="autoridades-title">
          <SectionHeading
            id="autoridades-title"
            title="Estrutura organizacional e autoridades"
            subtitle={`${formatNumber(autoridades.length)} documento(s) oficial(is) localizado(s) na API da Prefeitura.`}
          />
          {autoridades.length === 0 ? (
            <EmptyState>
              Nenhum documento de autoridades foi localizado no snapshot atual.
              Consulte a{' '}
              <ExternalLink href="https://transparencia.santarem.pa.gov.br/">
                fonte oficial
              </ExternalLink>
              .
            </EmptyState>
          ) : (
            <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0, display: 'grid', gap: 1.5 }}>
              {autoridades.map((document, index) => (
                <Box
                  component="li"
                  key={`${document.url}-${index}`}
                  sx={{
                    border: '1px solid var(--surface-border)',
                    borderRadius: 2,
                    p: 2,
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 1.5,
                  }}
                >
                  <DescriptionIcon
                    sx={{ fontSize: 26, color: 'var(--brand-blue, #0b5597)', flexShrink: 0, mt: 0.25 }}
                    aria-hidden="true"
                  />
                  <Box sx={{ minWidth: 0 }}>
                    <Typography component="h3" sx={{ m: 0, fontSize: '1rem', fontWeight: 800 }}>
                      {document.title}
                    </Typography>
                    {document.description && (
                      <Typography
                        component="p"
                        sx={{ m: 0, mt: 0.5, color: 'var(--surface-muted)', fontSize: '0.88rem', lineHeight: 1.55 }}
                      >
                        {document.description}
                      </Typography>
                    )}
                    <Typography
                      component="p"
                      sx={{ m: 0, mt: 0.75, color: 'var(--surface-muted)', fontSize: '0.82rem' }}
                    >
                      Publicado em {formatDate(document.publicationAt)}
                    </Typography>
                    <Box sx={{ mt: 1 }}>
                      <ExternalLink href={document.url}>Abrir documento oficial (PDF)</ExternalLink>
                    </Box>
                  </Box>
                </Box>
              ))}
            </Box>
          )}
        </Surface>
      </Box>

      <Surface component="section" sx={{ mt: 3 }}>
        <Typography component="h2" sx={{ m: 0, mb: 1, fontSize: '1.1rem', fontWeight: 800 }}>
          Sobre os dados do Executivo
        </Typography>
        <Typography component="p" sx={{ m: 0, color: 'var(--surface-muted)', lineHeight: 1.65 }}>
          Os dados desta página vêm da API do Portal da Transparência de
          Santarém, no endpoint de documentos da estrutura organizacional. A
          Prefeitura não publica, nos endpoints consultados, registros de faltas,
          votações ou projetos de lei do prefeito — essas informações pertencem
          ao Poder Legislativo e estão na seção{' '}
          <Box component="a" href="#/camara" sx={{ fontWeight: 700 }}>
            Câmara
          </Box>
          .
        </Typography>
      </Surface>
    </PageContainer>
  );
}

export default PrefeitoPage;
