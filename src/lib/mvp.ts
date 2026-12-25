import { useCallback, useEffect, useState } from 'react';

export type MvpEndpoint =
  | 'vereadores'
  | 'prefeito'
  | 'gastos'
  | 'gastos-anuais'
  | 'licitacoes'
  | 'leis'
  | 'projetos';

export type NormaOrganica = {
  id: number;
  tipo: string;
  numero: string;
  ano: number;
  data: string;
  ementa: string;
  textoIntegral: string;
  materiaId?: number | null;
};

export type NormaVinculada = {
  id: number;
  tipoId: number;
  tipo: string;
  titulo: string;
  numero: string;
  ano: number;
  data: string;
  textoIntegral: string;
  status: StatusNorma;
  temas: string[];
};

export type ProjetoLei = {
  id: number;
  numero: number;
  ano: number;
  tipo: string;
  ementa: string;
  dataApresentacao: string;
  norma?: NormaVinculada | null;
};

export type MetricasVereador = {
  faltasJustificadas: number;
  faltasInjustificadas: number;
  projetosApresentados: number;
  projetosAprovados: number;
  projetosNaoAprovados: number;
  votacoes: number;
  pontosFaltasJustificadas: number;
  pontosFaltasInjustificadas: number;
  pontosProjetos: number;
  pontosAprovados: number;
  pontosVotacoes: number;
  pontuacao: number;
};

export type RankingPesos = {
  faltaInjustificada: number;
  faltaJustificada: number;
  projetoApresentado: number;
  projetoAprovado: number;
  votacao: number;
};

export type RankingVereador = {
  posicao: number;
  vereadorId: number;
  nome: string;
  foto?: string;
  presencasTotal: number;
  pontuacao: number;
  metricas: MetricasVereador;
};

export type VotoRecente = {
  voto: string;
  dataHora: string;
  descricao: string;
};

export type AusenciaRecente = {
  data: string;
  hora: string;
  observacao: string;
  anexo: string;
};

export type Vereador = {
  id: number;
  nome: string;
  nomeCompleto: string;
  foto?: string;
  email: string;
  telefone: string;
  profissao: string;
  votosRecebidos: number | null;
  mandatoInicio: string;
  mandatoFim: string;
  autorId?: number | null;
  votosTotal: number;
  votosPorTipo: Record<string, number>;
  votos?: VotoRecente[];
  votosRecentes?: VotoRecente[];
  presencasTotal: number;
  ausenciasTotal: number;
  ausencias?: AusenciaRecente[];
  ausenciasRecentes?: AusenciaRecente[];
  projetosTotal: number;
  projetos: ProjetoLei[];
  leisOrganicasTotal?: number;
  leisOrganicas?: ProjetoLei[];
  metricas?: MetricasVereador;
  posicaoRanking?: number | null;
};

export type VereadoresSnapshot = {
  atualizadoEm: string;
  legislatura: string;
  total: number;
  vereadores: Vereador[];
  normasOrganicas?: NormaOrganica[];
  normasOrganicasTotal?: number;
  ranking?: RankingVereador[];
  rankingPesos?: RankingPesos;
  rankingMetodologia?: string;
  rankingAtualizadoEm?: string;
};

export type AutoridadeDocumento = {
  title: string;
  description: string;
  publicationAt: string;
  url: string;
};

export type PrefeitoSnapshot = {
  atualizadoEm: string;
  agendaDisponivel: boolean;
  agendaObservacao: string;
  autoridades: AutoridadeDocumento[];
};

export type AnoGasto = {
  year: number;
  paid: number;
  effort: number;
  settle: number;
  budgetUpdated: number;
  partial: boolean;
  diffPaid: number | null;
  diffPercent: number | null;
};

export type MesGasto = {
  month: number;
  label: string;
  paid: number;
  effort: number;
  settle: number;
};

export type AnoMeses = {
  year: number;
  paid: number;
  effort: number;
  settle: number;
  budgetUpdated: number;
  months: MesGasto[];
};

export type GastosAnuaisSnapshot = {
  atualizadoEm: string;
  anos: AnoGasto[];
  meses: AnoMeses[];
  observacao: string;
};

export type UnidadeGasto = {
  id: string;
  name: string;
  paid: number;
  settle: number;
  effort: number;
  budgetUpdated: number;
};

export type Comprovante = {
  unidadeId?: string;
  unidadeName?: string;
  empenhoId: string;
  numeroEmpenho: string;
  favorecido: string;
  natureza: string;
  dataEmpenho: string;
  valorEmpenhado: number;
  valorPago: number;
  dataPagamento: string;
  valorPagamento: number;
  fornecedorPagamento: string;
  comprovanteUrl: string;
};

export type GastosSnapshot = {
  atualizadoEm: string;
  ano: number;
  mes: string;
  meta: {
    paid: number;
    effort: number;
    settle: number;
    total: number;
  };
  unidades: UnidadeGasto[];
  comprovantes: Comprovante[];
  fonte: string;
};

export type AnexoLicitacao = {
  title: string;
  url: string;
  tipo: string;
};

export type Licitacao = {
  id: number;
  numero: string;
  titulo: string;
  objeto: string;
  publicacao: string;
  status: string;
  abertura: string;
  local: string;
  categoria: string;
  anexos: AnexoLicitacao[];
};

export type Contrato = {
  id: number;
  ano: number;
  numero: string;
  descricao: string;
  url: string;
  valor: number;
  favorecido: string;
  cpfCnpj: string;
  licitacao: string;
  inicioVigencia: string;
  fimVigencia: string;
};

export type LicitacoesSnapshot = {
  atualizadoEm: string;
  licitacoes: Licitacao[];
  contratos: Contrato[];
  fonte: string;
};

export type StatusNorma = 'vigente' | 'alterada' | 'revogada';

export type NormaRevogadora = {
  id: number;
  titulo: string;
  data: string;
  textoIntegral: string;
};

export type NormaMunicipal = {
  id: number;
  tipoId: number;
  tipo: string;
  numero: string;
  ano: number;
  data: string;
  ementa: string;
  textoIntegral: string;
  temas: string[];
  materiaId?: number | null;
  status: StatusNorma;
  revogadaPor?: NormaRevogadora[];
};

export type LeisSnapshot = {
  atualizadoEm: string;
  totalNormas: number;
  totalVigentes: number;
  totalAlteradas: number;
  totalRevogadas: number;
  normas: NormaMunicipal[];
  temas: string[];
  anos: number[];
  observacao: string;
};

export type SituacaoProjeto = 'transformado' | 'tramitando' | 'encerrado';

export type NormaVinculadaProjeto = {
  id: number;
  tipoId: number;
  titulo: string;
  data: string;
  textoIntegral: string;
  status: StatusNorma;
};

export type ProjetoApresentado = {
  id: number;
  tipoId: number;
  tipo: string;
  numero: number;
  ano: number;
  data: string;
  ementa: string;
  textoOriginal: string;
  emTramitacao: boolean;
  situacao: SituacaoProjeto;
  observacao: string;
  temas: string[];
  norma: NormaVinculadaProjeto | null;
};

export type ProjetosSnapshot = {
  atualizadoEm: string;
  total: number;
  totalTransformados: number;
  totalEmTramitacao: number;
  totalForaTramitacao: number;
  projetos: ProjetoApresentado[];
  temas: string[];
  anos: number[];
  observacao: string;
};

export type SnapshotMap = {
  vereadores: VereadoresSnapshot;
  prefeito: PrefeitoSnapshot;
  gastos: GastosSnapshot;
  'gastos-anuais': GastosAnuaisSnapshot;
  licitacoes: LicitacoesSnapshot;
  leis: LeisSnapshot;
  projetos: ProjetosSnapshot;
};

export type AsyncState<T> =
  | { status: 'loading' }
  | { status: 'success'; data: T }
  | { status: 'error'; message: string };

export function useMvp<K extends MvpEndpoint>(
  endpoint: K,
  options?: { enabled?: boolean },
): {
  state: AsyncState<SnapshotMap[K]>;
  retry: () => void;
} {
  const enabled = options?.enabled ?? true;
  const [state, setState] = useState<AsyncState<SnapshotMap[K]>>({
    status: 'loading',
  });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!enabled) return;

    const controller = new AbortController();
    let active = true;

    async function load() {
      try {
        const response = await fetch(`/api/mvp/${endpoint}`, {
          signal: controller.signal,
          headers: { accept: 'application/json' },
        });
        const body = (await response.json().catch(() => null)) as
          | { message?: string; error?: string }
          | null;
        if (!response.ok) {
          throw new Error(
            body?.message ??
              (response.status === 503
                ? 'Os dados ainda não foram sincronizados.'
                : `Não foi possível carregar os dados (HTTP ${response.status}).`),
          );
        }
        if (active) {
          setState({
            status: 'success',
            data: body as unknown as SnapshotMap[K],
          });
        }
      } catch (error) {
        if (!active || controller.signal.aborted) return;
        setState({
          status: 'error',
          message:
            error instanceof Error
              ? error.message
              : 'Falha ao consultar o backend.',
        });
      }
    }

    void load();
    return () => {
      active = false;
      controller.abort();
    };
  }, [endpoint, attempt, enabled]);

  const retry = useCallback(() => {
    setState({ status: 'loading' });
    setAttempt((value) => value + 1);
  }, []);

  return { state, retry };
}
