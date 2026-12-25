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
              votações nominais, matérias legislativas, normas jurídicas,
              relações entre normas e assuntos oficiais.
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
            subtitle="Rotina semanal, cache em duas camadas e limite de requisições."
          />
          <Box component="ul" sx={{ m: 0, pl: 2.25, display: 'grid', gap: 1.25, lineHeight: 1.6 }}>
            <li>
              Um job agendado no GitHub Actions executa a sincronização
              semanalmente (às segundas-feiras, 06:17 UTC) e grava snapshots no{' '}
              <strong>PostgreSQL (Neon)</strong> e no <strong>Redis</strong>, com
              validade de 8 dias para manter os dados disponíveis entre as
              execuções.
            </li>
            <li>
              As requisições às APIs oficiais respeitam um limite abaixo de 60
              chamadas por minuto por provedor, com fila e janela deslizante.
            </li>
            <li>
              A pontuação e as posições do ranking estimado dos vereadores são
              recalculadas a cada sincronização a partir dos registros oficiais
              do mandato atual.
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
              <Pill tone="neutral">Leis e normas</Pill>
              <Typography component="p" sx={{ m: 0, flex: '1 1 320px', lineHeight: 1.6 }}>
                O dossiê de Leis do Município reúne as normas municipais do SAPL
                (leis ordinárias e complementares, Lei Orgânica e emendas,
                decretos, resoluções, decretos legislativos e regimento interno).
                A situação de cada norma é derivada das relações oficiais
                registradas no SAPL (<code>norma/normarelacionada</code>):
                revogação, suspensão ou inconstitucionalidade integral marcam a
                norma como revogada, e relações de alteração marcam como
                alterada. Normas sem relação
                registrada aparecem como vigentes, portanto o SAPL pode não
                refletir revogações não cadastradas. Os temas usam a taxonomia
                oficial de assuntos das normas; quando não há assunto
                informado, o item aparece como “Sem tema informado”.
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
              <Pill tone="neutral">Ranking estimado</Pill>
              <Typography component="p" sx={{ m: 0, flex: '1 1 320px', lineHeight: 1.6 }}>
                O ranking de vereadores exibido na página inicial e nos perfis é
                uma <strong>estimativa própria do portal</strong>, não uma nota
                oficial da Câmara Municipal. A pontuação usa a fórmula{' '}
                <strong>
                  0,2 × votações nominais + 0,7 × projetos apresentados não
                  aprovados + 1,5 × projetos aprovados − 1 × faltas
                  injustificadas − 0,01 × faltas justificadas
                </strong>
                , considerando somente o mandato atual (a partir da data de início
                do mandato registrada no SAPL, em 2025). As faltas justificadas
                são as justificativas de ausência protocoladas no SAPL
                (contando cada protocolo, inclusive quando há mais de um para o
                mesmo dia em sessões distintas). As faltas injustificadas são
                derivadas das sessões ordinárias do mandato que têm registro de
                presença na Câmara e nas quais o vereador não tem registro de
                presença nem justificativa protocolada; sessões sem nenhum
                registro de presença (por exemplo, solenes, especiais ou
                canceladas sem dados no SAPL) não são cobradas de ninguém. As
                votações são os registros nominais de voto (Sim, Não e Não
                Votou); os projetos incluem os tipos oficiais de projeto,
                inclusive Projetos de Emenda à Lei Orgânica (PELO). Como o campo
                de resultado do SAPL está vazio, a aprovação é inferida pela
                existência de norma vinculada à matéria (transformada em
                norma), e o projeto aprovado recebe peso 1,5 no lugar de 0,7,
                sem dupla contagem. Empates são desempatados por projetos
                aprovados, projetos apresentados, votações, menos faltas
                injustificadas, menos faltas justificadas e nome. A posição é
                recalculada a cada sincronização semanal e pode divergir de
                avaliações da própria Câmara ou de outros critérios de
                julgamento.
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
              <Pill tone="neutral">Projetos apresentados</Pill>
              <Typography component="p" sx={{ m: 0, flex: '1 1 320px', lineHeight: 1.6 }}>
                A situação dos projetos é derivada dos campos oficiais do SAPL:
                projetos com norma vinculada aparecem como “Transformado em
                norma”, os marcados como em tramitação aparecem como “Em
                tramitação” e os demais como “Fora de tramitação” (sem norma
                vinculada no SAPL). O dossiê de projetos reúne os tipos oficiais
                1 (Projeto de Lei Ordinária), 2 (Projeto de Resolução), 5
                (Projeto de Lei Complementar), 6 (Projeto de Decreto
                Legislativo), 13 (Projeto de Emenda à Lei Orgânica), 14
                (Ante-Projeto de Lei), 16 (Projeto de Lei de Terras) e 22
                (Projeto de Decreto Legislativo Financeiro). O campo de
                resultado do SAPL está vazio para todos os projetos e não há
                relação oficial útil de temas nas matérias; por isso os temas
                dos projetos usam os assuntos da norma vinculada, quando houver.
                As tramitações detalhadas de cada projeto não são carregadas
                para respeitar o limite de requisições das APIs oficiais.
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
