import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import {
  ExternalLink,
  PageContainer,
  PageHeader,
  Pill,
  SectionHeading,
  Surface,
} from '../components/Page';

function SobrePage() {
  return (
    <PageContainer>
      <PageHeader
        eyebrow="Sobre o projeto"
        title="Sua Santarém — transparência com fontes oficiais"
        description="Este portal reúne dados públicos de Santarém obtidos diretamente das APIs da Câmara Municipal e da Prefeitura. Nenhum número, gasto, voto ou documento é inventado ou preenchido manualmente."
      />

      <Box
        sx={{
          display: 'grid',
          gap: 2,
          gridTemplateColumns: { xs: '1fr', lg: 'repeat(2, minmax(0, 1fr))' },
          alignItems: 'start',
        }}
      >
        <Surface component="section">
          <SectionHeading
            title="Fontes dos dados"
            subtitle="Origem de cada conjunto exibido no portal."
          />
          <Box component="ul" sx={{ m: 0, pl: 2.25, display: 'grid', gap: 1.25, lineHeight: 1.6 }}>
            <li>
              <strong>Câmara Municipal:</strong> API pública do SAPL (
              <ExternalLink href="https://sapl.santarem.pa.leg.br/api/">
                sapl.santarem.pa.leg.br/api
              </ExternalLink>
              ) — parlamentares, mandatos, presenças, justificativas de ausência,
              votações nominais e matérias legislativas.
            </li>
            <li>
              <strong>Prefeitura:</strong> API do Portal da Transparência (
              <ExternalLink href="https://transparencia.santarem.pa.gov.br/base-de-dados-abertos">
                transparencia.santarem.pa.gov.br
              </ExternalLink>
              ) — despesas mensais, unidades orçamentárias, ordens de pagamento
              em PDF, licitações, contratos e documentos de autoridades.
            </li>
          </Box>
        </Surface>

        <Surface component="section">
          <SectionHeading
            title="Como os dados são atualizados"
            subtitle="Cache em duas camadas e limite de requisições."
          />
          <Box component="ul" sx={{ m: 0, pl: 2.25, display: 'grid', gap: 1.25, lineHeight: 1.6 }}>
            <li>
              Um job agendado no GitHub Actions executa a sincronização e grava
              snapshots no <strong>PostgreSQL (Neon)</strong> e no{' '}
              <strong>Redis</strong>.
            </li>
            <li>
              As requisições às APIs oficiais respeitam um limite abaixo de 60
              chamadas por minuto por provedor, com fila e janela deslizante.
            </li>
            <li>
              As páginas leem apenas dados do backend do portal. Se uma base
              ainda não tiver sido sincronizada, o portal informa isso em vez de
              exibir valores fictícios.
            </li>
          </Box>
        </Surface>

        <Surface component="section" sx={{ gridColumn: { lg: '1 / -1' } }}>
          <SectionHeading
            title="Limitações conhecidas"
            subtitle="Transparência também sobre o que a fonte oficial não oferece."
          />
          <Box sx={{ display: 'grid', gap: 1.5 }}>
            <Box
              sx={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 1.25,
                flexWrap: 'wrap',
                border: '1px solid var(--surface-border)',
                borderRadius: 2,
                p: 2,
              }}
            >
              <Pill tone="neutral">Agenda do prefeito</Pill>
              <Typography component="p" sx={{ m: 0, flex: '1 1 320px', lineHeight: 1.6 }}>
                O endpoint oficial de agenda do prefeito retorna erro 404 na API
                do Portal da Transparência. Por isso a seção do Prefeito exibe
                apenas os documentos oficiais de autoridades e registra essa
                indisponibilidade, sem estimar compromissos.
              </Typography>
            </Box>
            <Box
              sx={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 1.25,
                flexWrap: 'wrap',
                border: '1px solid var(--surface-border)',
                borderRadius: 2,
                p: 2,
              }}
            >
              <Pill tone="neutral">Comprovantes</Pill>
              <Typography component="p" sx={{ m: 0, flex: '1 1 320px', lineHeight: 1.6 }}>
                Os comprovantes exibidos são as ordens de pagamento em PDF
                publicadas pela Prefeitura para as unidades com maior volume de
                pagamento no mês de referência. Nem todo empenho possui ordem de
                pagamento disponível na API; apenas os documentos existentes são
                vinculados.
              </Typography>
            </Box>
            <Box
              sx={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 1.25,
                flexWrap: 'wrap',
                border: '1px solid var(--surface-border)',
                borderRadius: 2,
                p: 2,
              }}
            >
              <Pill tone="neutral">Leis Orgânicas</Pill>
              <Typography component="p" sx={{ m: 0, flex: '1 1 320px', lineHeight: 1.6 }}>
                A aba de Leis Orgânicas reúne as normas jurídicas do SAPL — a
                Lei Orgânica municipal e as Emendas promulgadas — e os Projetos
                de Emenda à Lei Orgânica (PELO) de autoria de cada vereador.
                Quando um PELO já foi promulgado, o portal exibe o vínculo com a
                emenda correspondente. As fotos dos vereadores são as imagens
                oficiais cadastradas no SAPL.
              </Typography>
            </Box>
            <Box
              sx={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 1.25,
                flexWrap: 'wrap',
                border: '1px solid var(--surface-border)',
                borderRadius: 2,
                p: 2,
              }}
            >
              <Pill tone="neutral">Ano em andamento</Pill>
              <Typography component="p" sx={{ m: 0, flex: '1 1 320px', lineHeight: 1.6 }}>
                O ano corrente é marcado como parcial. A diferença anual compara
                os totais já publicados, sem projeção ou ajuste proporcional.
              </Typography>
            </Box>
          </Box>
        </Surface>
      </Box>
    </PageContainer>
  );
}

export default SobrePage;
