import { useEffect, useState } from 'react';
import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import { Header } from './assets/components/header';
import { EmptyState, PageContainer, PageHeader } from './components/Page';
import BuscaPage from './pages/BuscaPage';
import CamaraPage from './pages/CamaraPage';
import GastosPage from './pages/GastosPage';
import HomePage from './pages/HomePage';
import LeisPage from './pages/LeisPage';
import LicitacoesPage from './pages/LicitacoesPage';
import PrefeitoPage from './pages/PrefeitoPage';
import SobrePage from './pages/SobrePage';
import { parseHash, type AppRoute } from './lib/router';

function renderRoute(route: AppRoute) {
  const [section, detail] = route.segments;
  switch (section) {
    case undefined:
      return <HomePage />;
    case 'camara':
      return <CamaraPage id={detail} />;
    case 'prefeito':
      return <PrefeitoPage />;
    case 'gastos':
      return <GastosPage />;
    case 'licitacoes':
      return <LicitacoesPage />;
    case 'leis':
      return (
        <LeisPage
          key={route.query.toString()}
          initialQuery={route.query.get('q') ?? ''}
          initialTab={route.query.get('tab')}
          initialId={route.query.get('id')}
        />
      );
    case 'buscar':
      return (
        <BuscaPage
          query={route.query.get('q') ?? ''}
          portal={route.query.get('portal') ?? 'todos'}
        />
      );
    case 'sobre':
      return <SobrePage />;
    default:
      return (
        <PageContainer>
          <PageHeader
            eyebrow="Página não encontrada"
            title="Não encontramos esta seção"
            description="O endereço informado não corresponde a nenhuma página do portal."
          />
          <EmptyState>
            <Box component="a" href="#/" sx={{ fontWeight: 700 }}>
              Voltar para a página inicial
            </Box>
          </EmptyState>
        </PageContainer>
      );
  }
}

function App() {
  const [route, setRoute] = useState<AppRoute>(() => parseHash(window.location.hash));

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHash(window.location.hash));
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  return (
    <>
      <Header activePath={route.path} route={route} />
      <Box component="main" id="conteudo" className="site-main">
        {renderRoute(route)}
      </Box>
      <Box
        component="footer"
        className="site-footer"
        sx={{
          mt: 4,
          py: 3,
          bgcolor: 'var(--header-bg-top)',
          color: 'var(--header-fg)',
          borderTop: '1px solid var(--header-border)',
        }}
      >
        <Container
          maxWidth={false}
          sx={{
            maxWidth: 1440,
            px: { xs: 2, md: 4 },
            display: 'flex',
            flexDirection: { xs: 'column', md: 'row' },
            alignItems: { xs: 'flex-start', md: 'center' },
            justifyContent: 'space-between',
            gap: 1.5,
          }}
        >
          <Typography component="p" sx={{ m: 0, fontSize: '0.86rem', lineHeight: 1.55 }}>
            <strong>Sua Santarém</strong> — dados públicos da Câmara Municipal e da
            Prefeitura de Santarém, com fontes oficiais e sem dados inventados.
          </Typography>
          <Box
            component="nav"
            aria-label="Fontes oficiais"
            sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, fontSize: '0.82rem' }}
          >
            <Box
              component="a"
              href="https://sapl.santarem.pa.leg.br/"
              target="_blank"
              rel="noopener noreferrer"
              sx={{ color: 'var(--header-fg)', textDecoration: 'underline', textUnderlineOffset: '3px' }}
            >
              SAPL Câmara
            </Box>
            <Box
              component="a"
              href="https://transparencia.santarem.pa.gov.br/"
              target="_blank"
              rel="noopener noreferrer"
              sx={{ color: 'var(--header-fg)', textDecoration: 'underline', textUnderlineOffset: '3px' }}
            >
              Portal da Transparência
            </Box>
            <Box
              component="a"
              href="#/sobre"
              sx={{ color: 'var(--header-fg)', textDecoration: 'underline', textUnderlineOffset: '3px' }}
            >
              Sobre os dados
            </Box>
          </Box>
        </Container>
      </Box>
    </>
  );
}

export default App;
