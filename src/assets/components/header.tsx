import { useEffect, useState, type FormEvent } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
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
import { buildSearchPath, navigate } from '../../lib/router';
import logoSantarem from './santaremLogo.png';

type NavItem = { label: string; href: string };

const NAV_ITEMS: readonly NavItem[] = [
  { label: 'Início', href: '#/' },
  { label: 'Câmara', href: '#/camara' },
  { label: 'Prefeito', href: '#/prefeito' },
  { label: 'Gastos', href: '#/gastos' },
  { label: 'Licitações', href: '#/licitacoes' },
  { label: 'Sobre', href: '#/sobre' },
];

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
}: {
  dark: boolean;
  highContrast: boolean;
  fontStep: number;
  onToggleDark: () => void;
  onToggleContrast: () => void;
  onChangeFont: (delta: number) => void;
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

            <Box component="a" href="#/sobre" sx={topLinkSx}>
              Mapa do Site
            </Box>

            <Box
              component="a"
              href="#/sobre"
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 0.75,
                bgcolor: '#ffffff',
                color: '#0b5597',
                fontSize: '0.8rem',
                fontWeight: 700,
                textDecoration: 'none',
                borderRadius: '999px',
                px: 1.5,
                py: 0.5,
                whiteSpace: 'nowrap',
                '&:hover': { bgcolor: 'var(--accent)', color: 'var(--accent-fg)' },
                transitionProperty: 'background-color, color',
              }}
            >
              <AccessibilityNewIcon sx={{ fontSize: 18 }} />
              Acessibilidade
            </Box>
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

function SearchBar() {
  const [query, setQuery] = useState('');
  const [portal, setPortal] = useState('todos');

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    navigate(buildSearchPath(query, portal));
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
          onChange={(event) => setPortal(event.target.value)}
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
          placeholder="O que você procura? Ex.: gastos, licitação ou vereador"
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

const Header = ({ activePath }: { activePath?: string }) => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [dark, setDark] = useState(false);
  const [highContrast, setHighContrast] = useState(false);
  const [fontStep, setFontStep] = useState(0);

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  }, [dark]);

  useEffect(() => {
    document.documentElement.dataset.contrast = highContrast ? 'high' : 'normal';
  }, [highContrast]);

  useEffect(() => {
    document.documentElement.style.fontSize = `${100 + fontStep * 6.25}%`;
  }, [fontStep]);

  const handleFontChange = (delta: number) => {
    setFontStep((current) => Math.max(-2, Math.min(2, current + delta)));
  };

  return (
    <Box component="header" className="site-header">
      <UtilityBar
        dark={dark}
        highContrast={highContrast}
        fontStep={fontStep}
        onToggleDark={() => setDark((value) => !value)}
        onToggleContrast={() => setHighContrast((value) => !value)}
        onChangeFont={handleFontChange}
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

          <SearchBar />
        </Container>
      </Box>

      <MobileMenu
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        dark={dark}
        onToggleDark={() => setDark((value) => !value)}
        activePath={activePath}
      />
    </Box>
  );
};

export { Header };
