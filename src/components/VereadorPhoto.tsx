import { useState } from 'react';
import Box from '@mui/material/Box';
import PersonIcon from '@mui/icons-material/Person';

export type VereadorPhotoVariant = 'card' | 'detail' | 'ranking';

const SIZES: Record<VereadorPhotoVariant, { width: number; height: number; icon: number }> = {
  card: { width: 68, height: 86, icon: 32 },
  detail: { width: 132, height: 168, icon: 56 },
  ranking: { width: 64, height: 80, icon: 30 },
};

export function VereadorPhoto({
  nome,
  foto,
  variant = 'card',
}: {
  nome: string;
  foto?: string;
  variant?: VereadorPhotoVariant;
}) {
  const [failed, setFailed] = useState(false);
  const src = foto?.trim();
  const { width, height, icon } = SIZES[variant];

  if (!src || failed) {
    return (
      <Box
        aria-hidden="true"
        sx={{
          width,
          height,
          flexShrink: 0,
          display: 'grid',
          placeItems: 'center',
          borderRadius: 2,
          border: '1px solid var(--surface-border)',
          bgcolor: 'var(--page-bg)',
          color: 'var(--surface-muted)',
        }}
      >
        <PersonIcon sx={{ fontSize: icon }} />
      </Box>
    );
  }

  return (
    <Box
      component="img"
      src={src}
      alt={`Foto oficial de ${nome}`}
      loading={variant === 'detail' ? 'eager' : 'lazy'}
      decoding="async"
      onError={() => setFailed(true)}
      sx={{
        width,
        height,
        flexShrink: 0,
        objectFit: 'cover',
        objectPosition: 'center top',
        borderRadius: 2,
        border: '1px solid var(--surface-border)',
        bgcolor: 'var(--page-bg)',
      }}
    />
  );
}
