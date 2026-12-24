import { useEffect, useState, type FormEvent } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Divider from '@mui/material/Divider';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import InputBase from '@mui/material/InputBase';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';
import Switch from '@mui/material/Switch';
import Typography from '@mui/material/Typography';
import AccessibilityNewIcon from '@mui/icons-material/AccessibilityNew';
import CloseIcon from '@mui/icons-material/Close';
import ContrastIcon from '@mui/icons-material/Contrast';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import LightModeIcon from '@mui/icons-material/LightMode';
import MenuIcon from '@mui/icons-material/Menu';
import SearchIcon from '@mui/icons-material/Search';
import { buildSearchPath, navigate, type AppRoute } from '../../lib/router';
import logoSantarem from './santaremLogo.png';

type NavItem = { label: string; href: string };

const NAV_ITEMS: readonly NavItem[] = [
  { label: 'Início', href: '#/' },
  { label: 'Câmara', href: '#/camara' },
  { label: 'Leis', href: '#/leis' },
  { label: 'Prefeito', href: '#/prefeito' },
  { label: 'Gastos', href: '#/gastos' },
  { label: 'Licitações', href: '#/licitacoes' },
  { label: 'Sobre', href: '#/sobre' },
];

const SITE_MAP_ITEMS: ReadonlyArray<{ label: string; href: string; description: string }> = [
  {
    label: 'Início',
    href: '#/',
    description: 'Resumo dos dados e atalhos para as seções do portal.',
  },
  {
    label: 'Câmara e vereadores',
    href: '#/camara',
    description: 'Presenças, faltas, votações, projetos de lei e leis orgânicas por vereador.',
  },
  {
    label: 'Leis do Município',
    href: '#/leis',
    description: 'Dossiê de leis e normas municipais e projetos apresentados, com busca, temas e anos.',
  },
  {
    label: 'Prefeito e autoridades',
    href: '#/prefeito',
    description: 'Documentos oficiais de autoridades e status da agenda do prefeito.',
  },
  {
    label: 'Gastos e comprovantes',
    href: '#/gastos',
    description: 'Totais anuais, diferença entre exercícios, unidades e comprovantes em PDF.',
  },
  {
    label: 'Licitações e contratos',
    href: '#/licitacoes',
    description: 'Processos licitatórios, anexos e contratos publicados.',
  },
  {
    label: 'Busca no portal',
    href: '#/buscar',
    description: 'Pesquisa integrada nos dados da Câmara, da Prefeitura e das leis municipais.',
  },
  {
    label: 'Sobre o projeto',
    href: '#/sobre',
    description: 'Fontes oficiais, atualização dos dados e limitações conhecidas.',
  },
];

const PREFS_KEY = 'sua-santarem:preferencias';
const SEARCH_PORTALS = ['todos', 'prefeitura', 'camara', 'gastos', 'leis'] as const;

type AccessibilityPrefs = {
  dark: boolean;
  highContrast: boolean;
  fontStep: number;
};

const DEFAULT_PREFS: AccessibilityPrefs = {
  dark: false,
  highContrast: false,
  fontStep: 0,
};

function loadPrefs(): AccessibilityPrefs {
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<AccessibilityPrefs>;
    return {
      dark: Boolean(parsed.dark),
      highContrast: Boolean(parsed.highContrast),
      fontStep:
        typeof parsed.fontStep === 'number'
          ? Math.max(-2, Math.min(2, Math.round(parsed.fontStep)))
          : 0,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

function normalizePortal(value: string | null | undefined): string {
  return value && (SEARCH_PORTALS as readonly string[]).includes(value) ? value : 'todos';
}

function isNavActive(activePath: string | undefined, href: string): boolean {
  if (!activePath) return false;
  const target = href.replace(/^#/, '');
  if (target === '/') return activePath === '/';
  return activePath === target || activePath.startsWith(`${target}/`);
}

const CONTAINER_SX = {
  maxWidth: 1440,
  px: { xs: 2, md: 4 },
} as const;

const utilityButtonSx = {
  color: 'var(--header-muted)',
  fontSize: '0.76rem',
  fontWeight: 600,
  textTransform: 'none',
  minWidth: 0,
  px: 1,
  py: 0.25,
  lineHeight: 1.4,
  borderRadius: 1.5,
  '&:hover': { bgcolor: 'var(--header-panel)', color: 'var(--header-fg)' },
  '&.Mui-disabled': { color: 'var(--header-border)' },
  transitionProperty: 'background-color, color',
} as const;

const topLinkSx = {
  color: 'var(--header-muted)',
  fontSize: '0.76rem',
  fontWeight: 600,
  textDecoration: 'none',
  px: 0.75,
  py: 0.25,
  borderRadius: 1.5,
  display: { xs: 'none', sm: 'inline-flex' },
  alignItems: 'center',
  whiteSpace: 'nowrap',
  '&:hover': { bgcolor: 'var(--header-panel)', color: 'var(--header-fg)' },
  transitionProperty: 'background-color, color',
} as const;

const navButtonSx = {
  color: 'var(--header-fg)',
  fontWeight: 600,
  fontSize: '0.95rem',
  textTransform: 'none',
  px: 1.25,
  py: 0.85,
  borderRadius: 1.5,
  whiteSpace: 'nowrap',
  '&:hover': { bgcolor: 'var(--header-panel)' },
  transitionProperty: 'background-color',
} as const;

function UtilityBar({
  dark,
  highContrast,
  fontStep,
  onToggleDark,
  onToggleContrast,
  onChangeFont,
  onOpenA11y,
  onOpenSitemap,
}: {
  dark: boolean;
  highContrast: boolean;
  fontStep: number;
  onToggleDark: () => void;
  onToggleContrast: () => void;
  onChangeFont: (delta: number) => void;
  onOpenA11y: () => void;
  onOpenSitemap: () => void;
}) {
  return (
    <Box
      sx={{
        bgcolor: 'var(--header-bg-top)',
        color: 'var(--header-fg)',
        borderBottom: '1px solid var(--header-border)',
      }}
    >
      <Container maxWidth={false} sx={CONTAINER_SX}>
        <Box
          sx={{
            minHeight: 38,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            columnGap: 2,
            rowGap: 0.5,
            flexWrap: 'wrap',
            py: { xs: 0.75, md: 0 },
          }}
        >
          <Box
            component="nav"
            aria-label="Links institucionais"
            sx={{
              display: { xs: 'none', md: 'flex' },
              alignItems: 'center',
              gap: 0.5,
              color: 'var(--header-muted)',
            }}
          >
            <Typography component="span" sx={{ fontSize: '0.76rem', fontWeight: 700, mr: 0.5 }}>
              Sua Santarém
            </Typography>
            <Box
              component="a"
              href="https://transparencia.santarem.pa.gov.br/"
              target="_blank"
              rel="noopener noreferrer"
              sx={topLinkSx}
            >
              Portal da Transparência
            </Box>
            <Box
              component="a"
              href="https://transparencia.santarem.pa.gov.br/base-de-dados-abertos"
              target="_blank"
              rel="noopener noreferrer"
              sx={topLinkSx}
            >
              Dados Abertos
            </Box>
            <Box
              component="a"
              href="https://sapl.santarem.pa.leg.br/"
              target="_blank"
              rel="noopener noreferrer"
              sx={topLinkSx}
            >
              Câmara Municipal
            </Box>
          </Box>

          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: { xs: 0.5, md: 1 },
              ml: { xs: 0, md: 'auto' },
              width: { xs: '100%', md: 'auto' },
              justifyContent: { xs: 'space-between', md: 'flex-end' },
              flexWrap: 'wrap',
            }}
          >
            <Button
              size="small"
              onClick={onToggleContrast}
              aria-pressed={highContrast}
              startIcon={<ContrastIcon sx={{ fontSize: 16 }} />}
              sx={utilityButtonSx}
            >
              Alto Contraste
            </Button>

            <Divider orientation="vertical" flexItem sx={{ borderColor: 'var(--header-border)', my: 0.75 }} />

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.25 }}>
              <Button
                size="small"
                onClick={() => onChangeFont(1)}
                disabled={fontStep >= 2}
                aria-label="Aumentar tamanho da fonte"
                sx={utilityButtonSx}
              >
                A+
              </Button>
              <Button
                size="small"
                onClick={() => onChangeFont(-1)}
                disabled={fontStep <= -2}
                aria-label="Diminuir tamanho da fonte"
                sx={utilityButtonSx}
              >
                A-
              </Button>
            </Box>

            <Divider
              orientation="vertical"
              flexItem
              sx={{ borderColor: 'var(--header-border)', my: 0.75, display: { xs: 'none', sm: 'block' } }}
            />

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              {dark ? (
                <LightModeIcon sx={{ fontSize: 16, color: 'var(--header-muted)' }} />
              ) : (
                <DarkModeIcon sx={{ fontSize: 16, color: 'var(--header-muted)' }} />
              )}
              <Typography component="span" sx={{ fontSize: '0.76rem', fontWeight: 600, color: 'var(--header-muted)' }}>
                Modo Escuro
              </Typography>
              <Switch
                checked={dark}
                onChange={onToggleDark}
                size="small"
                slotProps={{ input: { 'aria-label': 'Alternar modo escuro' } }}
                sx={{
                  p: 0.5,
                  '& .MuiSwitch-switchBase': { color: 'var(--header-muted)' },
                  '& .MuiSwitch-switchBase.Mui-checked': { color: 'var(--accent)' },
                  '& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': { bgcolor: 'var(--accent)' },
                  '& .MuiSwitch-track': { border: '1px solid var(--header-border)', bgcolor: 'var(--header-panel)' },
                }}
              />
            </Box>

            <Button
              size="small"
              onClick={onOpenSitemap}
              aria-haspopup="dialog"
              sx={{ ...topLinkSx, border: 0, bgcolor: 'transparent', cursor: 'pointer' }}
            >
              Mapa do Site
            </Button>

            <Button
              onClick={onOpenA11y}
              aria-haspopup="dialog"
              startIcon={<AccessibilityNewIcon sx={{ fontSize: 18 }} />}
              sx={{
                bgcolor: '#ffffff',
                color: '#0b5597',
                fontSize: '0.8rem',
                fontWeight: 700,
                textTransform: 'none',
                lineHeight: 1.4,
                borderRadius: '999px',
                px: 1.5,
                py: 0.5,
                minWidth: 0,
                whiteSpace: 'nowrap',
                '&:hover': { bgcolor: 'var(--accent)', color: 'var(--accent-fg)' },
                transitionProperty: 'background-color, color',
              }}
            >
              Acessibilidade
            </Button>
          </Box>
        </Box>
      </Container>
    </Box>
  );
}

function Brand() {
  return (
    <Box
      component="a"
      href="#/"
      aria-label="Sua Santarém — página inicial"
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: { xs: 1.5, md: 2 },
        color: 'inherit',
        textDecoration: 'none',
        borderRadius: 2,
        minWidth: 0,
      }}
    >
      <Box
        sx={{
          width: { xs: 60, sm: 72, md: 84 },
          height: { xs: 60, sm: 72, md: 84 },
          bgcolor: '#ffffff',
          borderRadius: '18px',
          p: 0.75,
          display: 'grid',
          placeItems: 'center',
          flexShrink: 0,
          boxShadow: '0 6px 18px rgba(0, 0, 0, 0.2)',
        }}
      >
        <Box
          component="img"
          src={logoSantarem}
          alt=""
          sx={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
        />
      </Box>

      <Box sx={{ minWidth: 0 }}>
        <Typography
          component="span"
          sx={{
            display: 'block',
            fontSize: { xs: '0.62rem', md: '0.7rem' },
            fontWeight: 700,
            letterSpacing: '0.16em',
            textTransform: 'uppercase',
            color: 'var(--accent)',
            lineHeight: 1.4,
          }}
        >
          Transparência Legislativa
        </Typography>
        <Typography
          component="span"
          sx={{
            display: 'block',
            fontSize: 'clamp(1.4rem, 2.3vw, 2.1rem)',
            fontWeight: 800,
            lineHeight: 1.08,
            letterSpacing: '-0.01em',
            color: 'var(--header-fg)',
          }}
        >
          Sua Santarém
        </Typography>
        <Typography
          component="span"
          sx={{
            display: 'block',
            mt: 0.35,
            fontSize: { xs: '0.72rem', md: '0.82rem' },
            fontStyle: 'italic',
            color: 'var(--header-muted)',
          }}
        >
          Sua ferramenta de transparência legislativa
        </Typography>
      </Box>
    </Box>
  );
}

function SearchBar({ route }: { route?: AppRoute }) {
  const isSearchRoute = route?.path === '/buscar';
  const [query, setQuery] = useState(() =>
    isSearchRoute ? route?.query.get('q') ?? '' : '',
  );
  const [portal, setPortal] = useState(() =>
    isSearchRoute ? normalizePortal(route?.query.get('portal')) : 'todos',
  );

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    navigate(buildSearchPath(query, portal));
  };

  const handlePortalChange = (nextPortal: string) => {
    setPortal(nextPortal);
    navigate(buildSearchPath(query, nextPortal));
  };

  return (
    <Box
      component="form"
      role="search"
      onSubmit={handleSubmit}
      sx={{
        mt: { xs: 2.5, md: 2.5 },
        display: 'flex',
        flexDirection: { xs: 'column', sm: 'row' },
        alignItems: { xs: 'stretch', sm: 'center' },
        bgcolor: 'var(--surface)',
        color: 'var(--surface-fg)',
        borderRadius: { xs: 3, sm: '999px' },
        overflow: 'hidden',
        boxShadow: '0 10px 28px rgba(0, 0, 0, 0.18)',
        border: '1px solid var(--surface-border)',
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          px: { xs: 2, sm: 2.75 },
          minWidth: { sm: 200 },
          borderRight: { sm: '1px solid var(--surface-border)' },
          borderBottom: { xs: '1px solid var(--surface-border)', sm: 'none' },
        }}
      >
        <Box
          component="select"
          aria-label="Portal de busca"
          value={portal}
          onChange={(event) => handlePortalChange(event.target.value)}
          sx={{
            border: 0,
            outline: 0,
            bgcolor: 'transparent',
            color: 'inherit',
            font: 'inherit',
            fontWeight: 700,
            width: '100%',
            py: 1.6,
            cursor: 'pointer',
            '&:focus-visible': { outline: '2px solid var(--focus-ring)', outlineOffset: 2, borderRadius: 1 },
            '& option': { color: '#12243a', backgroundColor: '#ffffff' },
          }}
        >
          <option value="todos">Todos os portais</option>
          <option value="prefeitura">Prefeitura</option>
          <option value="camara">Câmara</option>
          <option value="gastos">Gastos</option>
          <option value="leis">Leis</option>
        </Box>
      </Box>

      <Box
        sx={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          px: { xs: 2, sm: 2.75 },
          minHeight: { xs: 48, sm: 56 },
        }}
      >
        <InputBase
          fullWidth
          name="q"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="O que você procura? Ex.: Lei 23.130, PLO 1615/2026, gastos ou vereador"
          slotProps={{ input: { 'aria-label': 'Buscar no portal' } }}
          sx={{
            fontSize: { xs: '0.92rem', sm: '1rem' },
            color: 'var(--surface-fg)',
            '& input::placeholder': { color: 'var(--surface-muted)', opacity: 1 },
          }}
        />
      </Box>

      <Button
        type="submit"
        startIcon={<SearchIcon />}
        sx={{
          bgcolor: 'var(--accent)',
          color: 'var(--accent-fg)',
          fontWeight: 800,
          fontSize: '1rem',
          textTransform: 'none',
          borderRadius: { xs: 0, sm: '999px' },
          px: { xs: 2, sm: 3.5 },
          minHeight: { xs: 48, sm: 56 },
          boxShadow: 'none',
          '&:hover': { bgcolor: 'var(--accent-hover)', boxShadow: 'none' },
          transitionProperty: 'background-color',
        }}
      >
        Pesquisar
      </Button>
    </Box>
  );
}

function MobileMenu({
  open,
  onClose,
  dark,
  onToggleDark,
  activePath,
}: {
  open: boolean;
  onClose: () => void;
  dark: boolean;
  onToggleDark: () => void;
  activePath?: string;
}) {
  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      slotProps={{
        paper: {
          sx: {
            width: 310,
            maxWidth: '85vw',
            bgcolor: 'var(--header-bg-deep)',
            color: 'var(--header-fg)',
          },
        },
      }}
    >
      <Box sx={{ p: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Typography component="p" sx={{ m: 0, fontWeight: 800, fontSize: '1.05rem' }}>
          Sua Santarém
        </Typography>
        <IconButton aria-label="Fechar menu" onClick={onClose} sx={{ color: 'inherit' }}>
          <CloseIcon />
        </IconButton>
      </Box>
      <Divider sx={{ borderColor: 'var(--header-border)' }} />
      <List component="nav" aria-label="Navegação principal (mobile)" sx={{ py: 1 }}>
        {NAV_ITEMS.map((item) => {
          const active = isNavActive(activePath, item.href);
          return (
            <ListItemButton
              key={item.label}
              component="a"
              href={item.href}
              onClick={onClose}
              aria-current={active ? 'page' : undefined}
              sx={{
                color: 'inherit',
                fontWeight: active ? 800 : 600,
                bgcolor: active ? 'var(--header-panel-strong)' : 'transparent',
                '&:hover': { bgcolor: 'var(--header-panel)' },
              }}
            >
              <ListItemText primary={item.label} />
            </ListItemButton>
          );
        })}
      </List>
      <Divider sx={{ borderColor: 'var(--header-border)' }} />
      <Box sx={{ p: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
        <Typography component="span" sx={{ fontSize: '0.85rem', color: 'var(--header-muted)' }}>
          Modo Escuro
        </Typography>
        <Switch
          checked={dark}
          onChange={onToggleDark}
          size="small"
          slotProps={{ input: { 'aria-label': 'Alternar modo escuro' } }}
          sx={{
            '& .MuiSwitch-switchBase': { color: 'var(--header-muted)' },
            '& .MuiSwitch-switchBase.Mui-checked': { color: 'var(--accent)' },
            '& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': { bgcolor: 'var(--accent)' },
            '& .MuiSwitch-track': { border: '1px solid var(--header-border)', bgcolor: 'var(--header-panel)' },
          }}
        />
      </Box>
    </Drawer>
  );
}

function AccessibilityDialog({
  open,
  onClose,
  dark,
  highContrast,
  fontStep,
  onToggleDark,
  onToggleContrast,
  onChangeFont,
  onReset,
}: {
  open: boolean;
  onClose: () => void;
  dark: boolean;
  highContrast: boolean;
  fontStep: number;
  onToggleDark: () => void;
  onToggleContrast: () => void;
  onChangeFont: (delta: number) => void;
  onReset: () => void;
}) {
  const rowSx = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 2,
    py: 1.5,
    borderBottom: '1px solid var(--surface-border)',
  } as const;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="xs"
      aria-labelledby="a11y-dialog-title"
      slotProps={{
        paper: {
          sx: {
            bgcolor: 'var(--surface)',
            color: 'var(--surface-fg)',
            border: '1px solid var(--surface-border)',
          },
        },
      }}
    >
      <DialogTitle id="a11y-dialog-title" sx={{ fontWeight: 800, fontSize: '1.15rem' }}>
        Opções de acessibilidade
      </DialogTitle>
      <DialogContent>
        <Box sx={rowSx}>
          <Box>
            <Typography component="p" sx={{ m: 0, fontWeight: 700 }}>
              Modo escuro
            </Typography>
            <Typography component="p" sx={{ m: 0, color: 'var(--surface-muted)', fontSize: '0.82rem' }}>
              Reduz o brilho da tela com fundo escuro.
            </Typography>
          </Box>
          <Switch
            checked={dark}
            onChange={onToggleDark}
            slotProps={{ input: { 'aria-label': 'Alternar modo escuro' } }}
          />
        </Box>
        <Box sx={rowSx}>
          <Box>
            <Typography component="p" sx={{ m: 0, fontWeight: 700 }}>
              Alto contraste
            </Typography>
            <Typography component="p" sx={{ m: 0, color: 'var(--surface-muted)', fontSize: '0.82rem' }}>
              Fundo preto, texto branco e realces em amarelo.
            </Typography>
          </Box>
          <Switch
            checked={highContrast}
            onChange={onToggleContrast}
            slotProps={{ input: { 'aria-label': 'Alternar alto contraste' } }}
          />
        </Box>
        <Box sx={{ ...rowSx, borderBottom: 0 }}>
          <Box>
            <Typography component="p" sx={{ m: 0, fontWeight: 700 }}>
              Tamanho do texto
            </Typography>
            <Typography component="p" sx={{ m: 0, color: 'var(--surface-muted)', fontSize: '0.82rem' }}>
              Atual: {100 + fontStep * 6.25}%
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
            <Button
              variant="outlined"
              size="small"
              onClick={() => onChangeFont(-1)}
              disabled={fontStep <= -2}
              aria-label="Diminuir tamanho da fonte"
              sx={{ minWidth: 40, fontWeight: 800, borderColor: 'var(--surface-border)' }}
            >
              A-
            </Button>
            <Button
              variant="outlined"
              size="small"
              onClick={() => onChangeFont(1)}
              disabled={fontStep >= 2}
              aria-label="Aumentar tamanho da fonte"
              sx={{ minWidth: 40, fontWeight: 800, borderColor: 'var(--surface-border)' }}
            >
              A+
            </Button>
          </Box>
        </Box>
        <Typography
          component="p"
          sx={{ m: 0, mt: 1.5, color: 'var(--surface-muted)', fontSize: '0.8rem', lineHeight: 1.55 }}
        >
          As preferências ficam salvas neste navegador e podem ser restauradas a
          qualquer momento.
        </Typography>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
        <Button onClick={onReset} sx={{ textTransform: 'none', fontWeight: 700 }}>
          Restaurar padrões
        </Button>
        <Button
          onClick={onClose}
          variant="contained"
          sx={{
            textTransform: 'none',
            fontWeight: 700,
            bgcolor: 'var(--brand-blue, #0b5597)',
            '&:hover': { bgcolor: 'var(--brand-blue-strong, #073c6d)' },
          }}
        >
          Fechar
        </Button>
      </DialogActions>
    </Dialog>
  );
}

function SitemapDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      aria-labelledby="sitemap-dialog-title"
      slotProps={{
        paper: {
          sx: {
            bgcolor: 'var(--surface)',
            color: 'var(--surface-fg)',
            border: '1px solid var(--surface-border)',
          },
        },
      }}
    >
      <DialogTitle id="sitemap-dialog-title" sx={{ fontWeight: 800, fontSize: '1.15rem' }}>
        Mapa do Site
      </DialogTitle>
      <DialogContent>
        <Box sx={{ display: 'grid', gap: 1 }}>
          {SITE_MAP_ITEMS.map((item) => (
            <Box
              key={item.href}
              component="a"
              href={item.href}
              onClick={onClose}
              sx={{
                display: 'block',
                border: '1px solid var(--surface-border)',
                borderRadius: 2,
                p: 1.5,
                color: 'inherit',
                textDecoration: 'none',
                transitionProperty: 'border-color, background-color',
                '&:hover': { borderColor: 'var(--brand-blue, #0b5597)', bgcolor: 'var(--page-bg)' },
              }}
            >
              <Typography component="span" sx={{ display: 'block', fontWeight: 800, fontSize: '0.95rem' }}>
                {item.label}
              </Typography>
              <Typography component="span" sx={{ display: 'block', mt: 0.25, color: 'var(--surface-muted)', fontSize: '0.84rem', lineHeight: 1.5 }}>
                {item.description}
              </Typography>
            </Box>
          ))}
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button
          onClick={onClose}
          variant="contained"
          sx={{
            textTransform: 'none',
            fontWeight: 700,
            bgcolor: 'var(--brand-blue, #0b5597)',
            '&:hover': { bgcolor: 'var(--brand-blue-strong, #073c6d)' },
          }}
        >
          Fechar
        </Button>
      </DialogActions>
    </Dialog>
  );
}

const Header = ({ activePath, route }: { activePath?: string; route?: AppRoute }) => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [a11yOpen, setA11yOpen] = useState(false);
  const [sitemapOpen, setSitemapOpen] = useState(false);
  const [prefs, setPrefs] = useState<AccessibilityPrefs>(loadPrefs);
  const { dark, highContrast, fontStep } = prefs;

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  }, [dark]);

  useEffect(() => {
    document.documentElement.dataset.contrast = highContrast ? 'high' : 'normal';
  }, [highContrast]);

  useEffect(() => {
    document.documentElement.style.fontSize = `${100 + fontStep * 6.25}%`;
  }, [fontStep]);

  useEffect(() => {
    try {
      window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // Storage may be unavailable in private browsing; preferences still apply.
    }
  }, [prefs]);

  const toggleDark = () => setPrefs((current) => ({ ...current, dark: !current.dark }));
  const toggleContrast = () =>
    setPrefs((current) => ({ ...current, highContrast: !current.highContrast }));
  const handleFontChange = (delta: number) => {
    setPrefs((current) => ({
      ...current,
      fontStep: Math.max(-2, Math.min(2, current.fontStep + delta)),
    }));
  };

  return (
    <Box component="header" className="site-header">
      <UtilityBar
        dark={dark}
        highContrast={highContrast}
        fontStep={fontStep}
        onToggleDark={toggleDark}
        onToggleContrast={toggleContrast}
        onChangeFont={handleFontChange}
        onOpenA11y={() => setA11yOpen(true)}
        onOpenSitemap={() => setSitemapOpen(true)}
      />

      <Box
        sx={{
          background: 'linear-gradient(135deg, var(--header-bg) 0%, var(--header-bg-deep) 100%)',
          color: 'var(--header-fg)',
        }}
      >
        <Container maxWidth={false} sx={{ ...CONTAINER_SX, pt: { xs: 2, md: 2.5 }, pb: { xs: 3, md: 3 } }}>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: { xs: 2, lg: 3 },
              py: { xs: 1.5, md: 1.5 },
            }}
          >
            <Brand />

            <Box
              component="nav"
              aria-label="Navegação principal"
              sx={{
                display: { xs: 'none', lg: 'flex' },
                alignItems: 'center',
                gap: { lg: 0.25, xl: 0.75 },
                ml: 'auto',
                justifyContent: 'flex-end',
                flexWrap: 'wrap',
              }}
            >
              {NAV_ITEMS.map((item) => {
                const active = isNavActive(activePath, item.href);
                return (
                  <Button
                    key={item.label}
                    component="a"
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    sx={{
                      ...navButtonSx,
                      ...(active ? { bgcolor: 'var(--header-panel-strong)' } : {}),
                    }}
                  >
                    {item.label}
                  </Button>
                );
              })}
            </Box>

            <IconButton
              aria-label="Abrir menu"
              aria-expanded={drawerOpen}
              onClick={() => setDrawerOpen(true)}
              sx={{
                display: { xs: 'inline-flex', lg: 'none' },
                ml: 'auto',
                color: 'var(--header-fg)',
                border: '1px solid var(--header-border)',
                bgcolor: 'var(--header-panel)',
                borderRadius: 2,
                '&:hover': { bgcolor: 'var(--header-panel-strong)' },
              }}
            >
              <MenuIcon />
            </IconButton>
          </Box>

          <SearchBar
            key={
              route?.path === '/buscar'
                ? `/buscar?${route.query.toString()}`
                : route?.path ?? 'inicio'
            }
            route={route}
          />
        </Container>
      </Box>

      <MobileMenu
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        dark={dark}
        onToggleDark={toggleDark}
        activePath={activePath}
      />

      <AccessibilityDialog
        open={a11yOpen}
        onClose={() => setA11yOpen(false)}
        dark={dark}
        highContrast={highContrast}
        fontStep={fontStep}
        onToggleDark={toggleDark}
        onToggleContrast={toggleContrast}
        onChangeFont={handleFontChange}
        onReset={() => setPrefs(DEFAULT_PREFS)}
      />

      <SitemapDialog open={sitemapOpen} onClose={() => setSitemapOpen(false)} />
    </Box>
  );
};

export { Header };
