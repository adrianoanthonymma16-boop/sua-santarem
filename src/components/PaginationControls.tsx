import Box from '@mui/material/Box';
import Pagination from '@mui/material/Pagination';
import Typography from '@mui/material/Typography';
import { formatNumber } from '../lib/format';

export function PaginationControls({
  page,
  pageCount,
  total,
  start,
  end,
  onPageChange,
  itemLabel = 'itens',
  ariaLabel = 'Paginação',
}: {
  page: number;
  pageCount: number;
  total: number;
  start: number;
  end: number;
  onPageChange: (page: number) => void;
  itemLabel?: string;
  ariaLabel?: string;
}) {
  if (total === 0) return null;

  return (
    <Box
      sx={{
        mt: 2.5,
        pt: 2,
        borderTop: '1px solid var(--surface-border)',
        display: 'flex',
        flexDirection: { xs: 'column', sm: 'row' },
        alignItems: { xs: 'flex-start', sm: 'center' },
        justifyContent: 'space-between',
        gap: 1.5,
      }}
    >
      <Typography
        component="p"
        sx={{ m: 0, color: 'var(--surface-muted)', fontSize: '0.84rem' }}
      >
        Exibindo {formatNumber(start + 1)}–{formatNumber(end)} de{' '}
        {formatNumber(total)} {itemLabel}
        {pageCount > 1 ? ` • Página ${formatNumber(page)} de ${formatNumber(pageCount)}` : ''}
      </Typography>
      {pageCount > 1 && (
        <Pagination
          count={pageCount}
          page={page}
          onChange={(_event, value) => onPageChange(value)}
          color="primary"
          size="small"
          shape="rounded"
          aria-label={ariaLabel}
          sx={{
            '& .MuiPaginationItem-root': { fontWeight: 700 },
          }}
        />
      )}
    </Box>
  );
}
