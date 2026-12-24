import { useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import InputBase from '@mui/material/InputBase';
import Typography from '@mui/material/Typography';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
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
import { tableSx } from '../components/tableSx';
import {
  formatBRL,
  formatCompactBRL,
  formatNumber,
  formatPercent,
  formatTimestamp,
  normalizeText,
} from '../lib/format';
import { useMvp, type AnoMeses } from '../lib/mvp';
import { usePagination } from '../lib/pagination';

function signedBRL(value: number): string {
  return `${value > 0 ? '+' : ''}${formatBRL(value)}`;
}

function monthPaid(year: AnoMeses | undefined, month: number): number | null {
  const found = year?.months.find((item) => item.month === month);
  return found ? found.paid : null;
}

function GastosPage() {
  const { state: anuaisState, retry: retryAnuais } = useMvp('gastos-anuais');
  const { state: gastosState, retry: retryGastos } = useMvp('gastos');
  const [receiptFilter, setReceiptFilter] = useState('');

  const unidades = useMemo(
    () => (gastosState.status === 'success' ? gastosState.data.unidades : []),
    [gastosState],
  );

  const comprovantes = useMemo(
    () =>
      gastosState.status === 'success'
        ? gastosState.data.comprovantes.filter((item) => item.comprovanteUrl)
        : [],
    [gastosState],
  );

  const filteredComprovantes = useMemo(() => {
    const query = normalizeText(receiptFilter);
    if (!query) return comprovantes;
    return comprovantes.filter((item) =>
      normalizeText(
        `${item.unidadeName ?? ''} ${item.numeroEmpenho} ${item.empenhoId} ${item.fornecedorPagamento} ${item.favorecido} ${item.natureza}`,
      ).includes(query),
    );
  }, [comprovantes, receiptFilter]);

  const unidadesPagination = usePagination(unidades, 10);
  const comprovantesPagination = usePagination(
    filteredComprovantes,
    10,
    normalizeText(receiptFilter),
  );

  const sortedYears = useMemo(
    () =>
      anuaisState.status === 'success'
        ? [...anuaisState.data.anos].sort((a, b) => a.year - b.year)
        : [],
    [anuaisState],
  );

  const firstYear = sortedYears.at(-2);
  const latestYear = sortedYears.at(-1);
  const previousSnapshot = firstYear
    ? anuaisState.status === 'success'
      ? anuaisState.data.meses.find((item) => item.year === firstYear.year)
      : undefined
    : undefined;
  const latestSnapshot = latestYear
    ? anuaisState.status === 'success'
      ? anuaisState.data.meses.find((item) => item.year === latestYear.year)
      : undefined
    : undefined;

  const monthlyRows = Array.from({ length: 12 }, (_, index) => index + 1)
    .map((month) => {
      const left = monthPaid(previousSnapshot, month);
      const right = monthPaid(latestSnapshot, month);
      const diff = left !== null && right !== null ? right - left : null;
      const percent =
        left !== null && right !== null && left > 0 && diff !== null
          ? (diff / left) * 100
          : null;
      return {
        month,
        label:
          latestSnapshot?.months.find((item) => item.month === month)?.label ??
          previousSnapshot?.months.find((item) => item.month === month)?.label ??
          `Mês ${month}`,
        left,
        right,
        diff,
        percent,
      };
    })
    .filter((row) => row.left !== null || row.right !== null);

  const maxPaid = Math.max(1, ...sortedYears.map((year) => year.paid));

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Portal da Transparência • Prefeitura"
        title="Gastos públicos, estimativa anual e comprovantes"
        description="Totais pagos, empenhados e liquidados por exercício, diferença entre os anos, distribuição mensal e comprovantes oficiais de pagamento."
        updatedAt={anuaisState.status === 'success' ? anuaisState.data.atualizadoEm : undefined}
      />

      {anuaisState.status === 'loading' && <LoadingState label="Carregando estimativa anual de gastos…" />}
      {anuaisState.status === 'error' && (
        <ErrorState message={anuaisState.message} onRetry={retryAnuais} />
      )}
      {anuaisState.status === 'success' && (
        <>
          <Surface component="section" aria-labelledby="annual-title" sx={{ mb: 3 }}>
            <SectionHeading
              id="annual-title"
              title="Estimativa de gasto por ano e diferença"
              subtitle={anuaisState.data.observacao}
            />

            <Box
              sx={{
                display: 'grid',
                gap: 2,
                gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' },
                mb: 3,
              }}
            >
              {sortedYears.map((year) => (
                <Surface
                  key={year.year}
                  component="article"
                  sx={{ bgcolor: 'var(--page-bg)', boxShadow: 'none' }}
                >
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 1,
                      flexWrap: 'wrap',
                      mb: 1,
                    }}
                  >
                    <Typography component="h3" sx={{ m: 0, fontSize: '1.45rem', fontWeight: 800 }}>
                      {year.year}
                    </Typography>
                    {year.partial ? (
                      <Pill tone="info">Ano parcial em andamento</Pill>
                    ) : (
                      <Pill>Exercício encerrado</Pill>
                    )}
                  </Box>
                  <Typography component="p" sx={{ m: 0, color: 'var(--surface-muted)', fontSize: '0.78rem', fontWeight: 700 }}>
                    Total pago
                  </Typography>
                  <Typography
                    component="p"
                    sx={{ m: 0, mt: 0.5, fontSize: { xs: '1.5rem', md: '1.8rem' }, fontWeight: 800, letterSpacing: '-0.02em' }}
                  >
                    {formatBRL(year.paid)}
                  </Typography>
                  {year.diffPaid !== null && (
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', mt: 1 }}>
                      <Pill tone="info">Diferença: {signedBRL(year.diffPaid)}</Pill>
                      <Pill tone="info">{formatPercent(year.diffPercent)}</Pill>
                      <Typography component="span" sx={{ color: 'var(--surface-muted)', fontSize: '0.8rem' }}>
                        frente a {sortedYears[sortedYears.indexOf(year) - 1]?.year ?? 'ano anterior'}
                      </Typography>
                    </Box>
                  )}
                  <Box
                    component="dl"
                    sx={{
                      m: 0,
                      mt: 2,
                      display: 'grid',
                      gap: 1,
                      gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, minmax(0, 1fr))' },
                      borderTop: '1px solid var(--surface-border)',
                      pt: 1.5,
                    }}
                  >
                    <Box>
                      <Typography component="dt" sx={{ color: 'var(--surface-muted)', fontSize: '0.74rem', fontWeight: 700 }}>
                        Empenhado
                      </Typography>
                      <Typography component="dd" sx={{ m: 0, mt: 0.25, fontWeight: 700, fontSize: '0.92rem' }}>
                        {formatCompactBRL(year.effort)}
                      </Typography>
                    </Box>
                    <Box>
                      <Typography component="dt" sx={{ color: 'var(--surface-muted)', fontSize: '0.74rem', fontWeight: 700 }}>
                        Liquidado
                      </Typography>
                      <Typography component="dd" sx={{ m: 0, mt: 0.25, fontWeight: 700, fontSize: '0.92rem' }}>
                        {formatCompactBRL(year.settle)}
                      </Typography>
                    </Box>
                    <Box>
                      <Typography component="dt" sx={{ color: 'var(--surface-muted)', fontSize: '0.74rem', fontWeight: 700 }}>
                        Dotação atualizada
                      </Typography>
                      <Typography component="dd" sx={{ m: 0, mt: 0.25, fontWeight: 700, fontSize: '0.92rem' }}>
                        {formatCompactBRL(year.budgetUpdated)}
                      </Typography>
                    </Box>
                  </Box>
                </Surface>
              ))}
            </Box>

            {sortedYears.length > 0 && (
              <Box
                component="figure"
                sx={{
                  m: 0,
                  p: { xs: 2, md: 2.5 },
                  borderRadius: 2,
                  border: '1px solid var(--surface-border)',
                  bgcolor: 'var(--page-bg)',
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                  <TrendingUpIcon sx={{ color: 'var(--brand-blue, #0b5597)' }} aria-hidden="true" />
                  <Typography component="h3" sx={{ m: 0, fontSize: '1rem', fontWeight: 800 }}>
                    Comparativo visual do total pago
                  </Typography>
                </Box>
                <Box
                  role="img"
                  aria-label={`Gráfico de barras do total pago por ano: ${sortedYears
                    .map((year) => `${year.year}: ${formatBRL(year.paid)}`)
                    .join('; ')}`}
                  sx={{ display: 'grid', gap: 1.5 }}
                >
                  {sortedYears.map((year) => {
                    const width = Math.max(2, (year.paid / maxPaid) * 100);
                    return (
                      <Box key={year.year} sx={{ display: 'grid', gridTemplateColumns: '64px 1fr', alignItems: 'center', gap: 1.5 }}>
                        <Typography component="span" sx={{ fontWeight: 800, fontSize: '0.9rem' }}>
                          {year.year}
                        </Typography>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
                          <Box
                            aria-hidden="true"
                            sx={{
                              height: 22,
                              width: `${width}%`,
                              minWidth: 4,
                              borderRadius: '6px',
                              background: 'linear-gradient(90deg, var(--brand-blue, #0b5597), var(--brand-blue-strong, #073c6d))',
                            }}
                          />
                          <Typography component="span" sx={{ fontSize: '0.82rem', fontWeight: 700, whiteSpace: 'nowrap' }}>
                            {formatCompactBRL(year.paid)}
                          </Typography>
                        </Box>
                      </Box>
                    );
                  })}
                </Box>
                <figcaption style={{ marginTop: 12, color: 'var(--surface-muted)', fontSize: '0.84rem', lineHeight: 1.55 }}>
                  O ano marcado como parcial ainda está em andamento; a comparação com o ano anterior é uma leitura direta dos totais publicados, sem projeção.
                </figcaption>
              </Box>
            )}
          </Surface>

          {monthlyRows.length > 0 && (
            <Surface component="section" aria-labelledby="monthly-title" sx={{ mb: 3, overflowX: 'auto' }}>
              <SectionHeading
                id="monthly-title"
                title="Diferença mês a mês"
                subtitle={`Comparação entre os pagamentos de ${firstYear?.year ?? '—'} e ${latestYear?.year ?? '—'} publicados pela Prefeitura.`}
              />
              <Box sx={{ overflowX: 'auto' }}>
                <Box component="table" sx={tableSx}>
                  <caption>
                    Valores pagos por mês, diferença absoluta e variação percentual.
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col">Mês</th>
                      <th scope="col" className="num">{firstYear?.year ?? 'Ano anterior'}</th>
                      <th scope="col" className="num">{latestYear?.year ?? 'Ano atual'}</th>
                      <th scope="col" className="num">Diferença</th>
                      <th scope="col" className="num">Variação</th>
                    </tr>
                  </thead>
                  <tbody>
                    {monthlyRows.map((row) => (
                      <tr key={row.month}>
                        <th scope="row" style={{ textTransform: 'none', letterSpacing: 0, fontSize: '0.88rem', color: 'var(--surface-fg)' }}>
                          {row.label}
                        </th>
                        <td className="num">{formatBRL(row.left)}</td>
                        <td className="num">{formatBRL(row.right)}</td>
                        <td className="num">{row.diff === null ? '—' : signedBRL(row.diff)}</td>
                        <td className="num">
                          {row.percent === null ? '—' : formatPercent(row.percent)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Box>
              </Box>
            </Surface>
          )}
        </>
      )}

      <Box
        component="section"
        aria-labelledby="gastos-mes-title"
        sx={{ mt: 4 }}
      >
        <Box sx={{ mb: 2 }}>
          <Typography
            id="gastos-mes-title"
            component="h2"
            sx={{ m: 0, fontSize: { xs: '1.35rem', md: '1.6rem' }, fontWeight: 800 }}
          >
            Gastos do mês e comprovantes
          </Typography>
          <Typography component="p" sx={{ m: 0, mt: 0.5, color: 'var(--surface-muted)', fontSize: '0.9rem', lineHeight: 1.55 }}>
            Unidades com maior volume de pagamento e comprovantes oficiais em PDF
            disponibilizados pela Prefeitura.
          </Typography>
        </Box>

        {gastosState.status === 'loading' && <LoadingState label="Carregando gastos do mês e comprovantes…" />}
        {gastosState.status === 'error' && (
          <ErrorState message={gastosState.message} onRetry={retryGastos} />
        )}
        {gastosState.status === 'success' && (
          <>
            <Box
              sx={{
                display: 'grid',
                gap: 2,
                gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(4, 1fr)' },
                mb: 3,
              }}
            >
              <StatCard label={`Pago em ${gastosState.data.mes}/${gastosState.data.ano}`} value={formatBRL(gastosState.data.meta.paid)} helper={`${formatNumber(gastosState.data.meta.total)} unidades no mês`} />
              <StatCard label="Empenhado no mês" value={formatBRL(gastosState.data.meta.effort)} />
              <StatCard label="Liquidado no mês" value={formatBRL(gastosState.data.meta.settle)} />
              <StatCard label="Comprovantes disponíveis" value={formatNumber(comprovantes.length)} helper="Ordens de pagamento das unidades com maior gasto" />
            </Box>

            <Surface component="section" aria-label="Unidades com maior gasto" sx={{ mb: 3 }}>
              <SectionHeading
                title={`Unidades por gasto — ${gastosState.data.mes}/${gastosState.data.ano}`}
                subtitle="As 15 unidades com maior valor pago no mês de referência."
              />
              {unidades.length === 0 ? (
                <EmptyState>Nenhuma unidade com gasto publicado para o mês de referência.</EmptyState>
              ) : (
                <>
                  <Box sx={{ overflowX: 'auto' }}>
                    <Box component="table" sx={tableSx}>
                      <caption>Valores pagos, empenhados e liquidados por unidade orçamentária.</caption>
                      <thead>
                        <tr>
                          <th scope="col">Unidade</th>
                          <th scope="col" className="num">Pago</th>
                          <th scope="col" className="num">Empenhado</th>
                          <th scope="col" className="num">Liquidado</th>
                          <th scope="col" className="num">Dotação atualizada</th>
                        </tr>
                      </thead>
                      <tbody>
                        {unidadesPagination.pageItems.map((unit) => (
                          <tr key={unit.id}>
                            <td>{unit.name}</td>
                            <td className="num">{formatBRL(unit.paid)}</td>
                            <td className="num">{formatBRL(unit.effort)}</td>
                            <td className="num">{formatBRL(unit.settle)}</td>
                            <td className="num">{formatBRL(unit.budgetUpdated)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </Box>
                  </Box>
                  <PaginationControls
                    page={unidadesPagination.page}
                    pageCount={unidadesPagination.pageCount}
                    total={unidadesPagination.total}
                    start={unidadesPagination.start}
                    end={unidadesPagination.end}
                    onPageChange={unidadesPagination.setPage}
                    itemLabel="unidades"
                    ariaLabel="Paginação de unidades orçamentárias"
                  />
                </>
              )}
            </Surface>

            <Surface component="section" aria-labelledby="comprovantes-title">
              <SectionHeading
                id="comprovantes-title"
                title="Comprovantes de pagamento"
                subtitle="Ordens de pagamento em PDF localizadas nas cinco unidades com maior volume de pagamento no mês. Cada link abre o documento oficial no domínio da Prefeitura."
              />
              {comprovantes.length === 0 ? (
                <EmptyState>
                  Nenhum comprovante em PDF foi localizado para as unidades do mês.
                  Consulte a{' '}
                  <ExternalLink href={gastosState.data.fonte}>base de dados abertos oficial</ExternalLink>.
                </EmptyState>
              ) : (
                <>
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
                    <Typography component="p" sx={{ m: 0, color: 'var(--surface-muted)', fontSize: '0.88rem' }}>
                      {formatNumber(filteredComprovantes.length)} de {formatNumber(comprovantes.length)} comprovantes exibidos.
                    </Typography>
                    <Box
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        border: '1px solid var(--surface-border)',
                        borderRadius: 2,
                        px: 1.5,
                        minWidth: { xs: '100%', md: 340 },
                        bgcolor: 'var(--page-bg)',
                      }}
                    >
                      <InputBase
                        value={receiptFilter}
                        onChange={(event) => setReceiptFilter(event.target.value)}
                        placeholder="Filtrar por unidade, fornecedor ou empenho..."
                        slotProps={{ input: { 'aria-label': 'Filtrar comprovantes de pagamento' } }}
                        sx={{ py: 1, fontSize: '0.9rem', color: 'var(--surface-fg)' }}
                        fullWidth
                      />
                    </Box>
                  </Box>
                  {filteredComprovantes.length === 0 ? (
                    <EmptyState>Nenhum comprovante encontrado com o filtro informado.</EmptyState>
                  ) : (
                    <>
                      <Box
                        component="ul"
                        sx={{
                          listStyle: 'none',
                          p: 0,
                          m: 0,
                          display: 'grid',
                          gap: 1.5,
                          gridTemplateColumns: { xs: '1fr', lg: 'repeat(2, minmax(0, 1fr))' },
                        }}
                      >
                        {comprovantesPagination.pageItems.map((item, index) => (
                          <Box
                            component="li"
                            key={`${item.empenhoId}-${item.comprovanteUrl}-${index}`}
                            sx={{
                              border: '1px solid var(--surface-border)',
                              borderRadius: 2,
                              p: 2,
                              display: 'flex',
                              flexDirection: 'column',
                              gap: 0.75,
                            }}
                          >
                            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}>
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                                <ReceiptLongIcon sx={{ fontSize: 20, color: 'var(--brand-blue, #0b5597)' }} aria-hidden="true" />
                                <Typography component="h3" sx={{ m: 0, fontSize: '0.95rem', fontWeight: 800 }}>
                                  Empenho nº {item.numeroEmpenho || item.empenhoId}
                                </Typography>
                              </Box>
                              <Pill tone="info">{formatBRL(item.valorPagamento || item.valorPago)}</Pill>
                            </Box>
                            {item.unidadeName && (
                              <Typography component="p" sx={{ m: 0, color: 'var(--brand-blue, #0b5597)', fontSize: '0.8rem', fontWeight: 700, lineHeight: 1.4 }}>
                                {item.unidadeName}
                              </Typography>
                            )}
                            <Typography component="p" sx={{ m: 0, fontSize: '0.88rem', lineHeight: 1.5 }}>
                              {item.fornecedorPagamento || item.favorecido || 'Favorecido não informado'}
                            </Typography>
                            <Typography component="p" sx={{ m: 0, color: 'var(--surface-muted)', fontSize: '0.82rem', lineHeight: 1.5 }}>
                              Pago em {item.dataPagamento || 'data não informada'} • Empenhado em {item.dataEmpenho || 'data não informada'}
                              {item.natureza ? ` • ${item.natureza}` : ''}
                            </Typography>
                            <Box sx={{ mt: 0.5 }}>
                              <ExternalLink href={item.comprovanteUrl}>Abrir comprovante oficial (PDF)</ExternalLink>
                            </Box>
                          </Box>
                        ))}
                      </Box>
                      <PaginationControls
                        page={comprovantesPagination.page}
                        pageCount={comprovantesPagination.pageCount}
                        total={comprovantesPagination.total}
                        start={comprovantesPagination.start}
                        end={comprovantesPagination.end}
                        onPageChange={comprovantesPagination.setPage}
                        itemLabel="comprovantes"
                        ariaLabel="Paginação de comprovantes de pagamento"
                      />
                    </>
                  )}
                </>
              )}
              <Typography component="p" sx={{ m: 0, mt: 2, color: 'var(--surface-muted)', fontSize: '0.8rem', lineHeight: 1.55 }}>
                Fonte:{' '}
                <ExternalLink href={gastosState.data.fonte}>Portal da Transparência — dados abertos</ExternalLink>
                . Dados atualizados em {formatTimestamp(gastosState.data.atualizadoEm)}.
              </Typography>
            </Surface>
          </>
        )}
      </Box>
    </PageContainer>
  );
}

export default GastosPage;
