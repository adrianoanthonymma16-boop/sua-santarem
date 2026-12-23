import type { ReactNode } from 'react';
import type { SxProps, Theme } from '@mui/material/styles';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import RefreshIcon from '@mui/icons-material/Refresh';
import { formatTimestamp } from '../lib/format';

const CONTAINER_SX = {
  maxWidth: 1440,
  px: { xs: 2, md: 4 },
} as const;

export function PageContainer({ children }: { children: ReactNode }) {
  return (
    <Container maxWidth={false} sx={{ ...CONTAINER_SX, py: { xs: 3, md: 5 } }}>
      {children}
    </Container>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  updatedAt,
  children,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  updatedAt?: string;
  children?: ReactNode;
}) {
  return (
    <Box component="header" sx={{ mb: { xs: 3, md: 4 }, maxWidth: 980 }}>
      <Typography
        component="p"
        sx={{
          m: 0,
          mb: 1,
          color: 'var(--brand-blue, #0b5597)',
          fontSize: '0.78rem',
          fontWeight: 800,
          letterSpacing: '0.14em',
          textTransform: 'uppercase',
        }}
      >
        {eyebrow}
      </Typography>
      <Typography
        component="h1"
        sx={{
          m: 0,
          fontSize: { xs: '1.75rem', md: '2.4rem' },
          fontWeight: 800,
          lineHeight: 1.15,
          letterSpacing: '-0.02em',
        }}
      >
        {title}
      </Typography>
      {description && (
        <Typography
          component="p"
          sx={{
            mt: 1.5,
            mb: 0,
            color: 'var(--surface-muted)',
            fontSize: { xs: '0.95rem', md: '1.05rem' },
            lineHeight: 1.6,
          }}
        >
          {description}
        </Typography>
      )}
      {updatedAt && (
        <Typography
          component="p"
          sx={{ mt: 1, mb: 0, color: 'var(--surface-muted)', fontSize: '0.82rem' }}
        >
          Dados atualizados em {formatTimestamp(updatedAt)}
        </Typography>
      )}
      {children && <Box sx={{ mt: 2 }}>{children}</Box>}
    </Box>
  );
}

export function Surface({
  children,
  sx,
  ...rest
}: {
  children: ReactNode;
  sx?: SxProps<Theme>;
  component?: 'section' | 'article' | 'aside' | 'div';
  'aria-labelledby'?: string;
}) {
  return (
    <Box
      {...rest}
      sx={{
        bgcolor: 'var(--surface)',
        color: 'var(--surface-fg)',
        border: '1px solid var(--surface-border)',
        borderRadius: 3,
        p: { xs: 2, md: 2.5 },
        boxShadow: '0 8px 24px rgba(3, 24, 38, 0.06)',
        ...sx,
      }}
    >
      {children}
    </Box>
  );
}

export function SectionHeading({
  id,
  title,
  subtitle,
  action,
}: {
  id?: string;
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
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
        <Typography
          id={id}
          component="h2"
          sx={{ m: 0, fontSize: { xs: '1.2rem', md: '1.4rem' }, fontWeight: 800 }}
        >
          {title}
        </Typography>
        {subtitle && (
          <Typography
            component="p"
            sx={{ m: 0, mt: 0.5, color: 'var(--surface-muted)', fontSize: '0.88rem' }}
          >
            {subtitle}
          </Typography>
        )}
      </Box>
      {action}
    </Box>
  );
}

export function StatCard({
  label,
  value,
  helper,
}: {
  label: string;
  value: string;
  helper?: string;
}) {
  return (
    <Surface sx={{ height: '100%' }}>
      <Typography
        component="p"
        sx={{ m: 0, color: 'var(--surface-muted)', fontSize: '0.78rem', fontWeight: 700 }}
      >
        {label}
      </Typography>
      <Typography
        component="p"
        sx={{ m: 0, mt: 0.75, fontSize: { xs: '1.25rem', md: '1.5rem' }, fontWeight: 800 }}
      >
        {value}
      </Typography>
      {helper && (
        <Typography
          component="p"
          sx={{ m: 0, mt: 0.5, color: 'var(--surface-muted)', fontSize: '0.8rem', lineHeight: 1.4 }}
        >
          {helper}
        </Typography>
      )}
    </Surface>
  );
}

export function LoadingState({ label = 'Carregando dados oficiais…' }: { label?: string }) {
  return (
    <Surface>
      <Box
        role="status"
        aria-live="polite"
        sx={{ display: 'flex', alignItems: 'center', gap: 1.5, color: 'var(--surface-muted)' }}
      >
        <CircularProgress size={22} aria-hidden="true" />
        <Typography component="span">{label}</Typography>
      </Box>
    </Surface>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <Alert
      severity="error"
      action={
        onRetry ? (
          <Button
            color="inherit"
            size="small"
            onClick={onRetry}
            startIcon={<RefreshIcon />}
            sx={{ textTransform: 'none', fontWeight: 700 }}
          >
            Tentar novamente
          </Button>
        ) : undefined
      }
    >
      {message}
    </Alert>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <Box
      sx={{
        border: '1px dashed var(--surface-border)',
        borderRadius: 2,
        p: 2.5,
        color: 'var(--surface-muted)',
        fontSize: '0.92rem',
        lineHeight: 1.6,
      }}
    >
      {children}
    </Box>
  );
}

export function Pill({
  children,
  tone = 'neutral',
}: {
  children: ReactNode;
  tone?: 'neutral' | 'positive' | 'negative' | 'info';
}) {
  const tones: Record<string, { bg: string; fg: string }> = {
    neutral: {
      bg: 'color-mix(in srgb, var(--surface-muted) 16%, transparent)',
      fg: 'var(--surface-fg)',
    },
    positive: {
      bg: 'var(--tone-positive-bg)',
      fg: 'var(--tone-positive-fg)',
    },
    negative: {
      bg: 'var(--tone-negative-bg)',
      fg: 'var(--tone-negative-fg)',
    },
    info: {
      bg: 'var(--tone-info-bg)',
      fg: 'var(--tone-info-fg)',
    },
  };
  const toneStyle = tones[tone] ?? tones.neutral;
  return (
    <Box
      component="span"
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        borderRadius: '999px',
        px: 1.1,
        py: 0.3,
        fontSize: '0.75rem',
        fontWeight: 700,
        lineHeight: 1.4,
        bgcolor: toneStyle?.bg,
        color: toneStyle?.fg,
        whiteSpace: 'nowrap',
      }}
    >
      {children}
    </Box>
  );
}

export function ExternalLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <Box
      component="a"
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      sx={{
        color: 'var(--brand-blue, #0b5597)',
        fontWeight: 700,
        textDecoration: 'underline',
        textUnderlineOffset: '3px',
        '&:hover': { color: 'var(--brand-blue-strong, #073c6d)' },
      }}
    >
      {children}
    </Box>
  );
}
