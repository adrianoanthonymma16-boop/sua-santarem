import { writeCache } from '../server/cache.js';
import { closePool } from '../server/db.js';
import { closeRedis } from '../server/redis.js';
import type { Source } from '../server/santarem.js';

const PREFEITURA = 'https://transparencia.santarem.pa.gov.br/api/v1';
const SAPL = 'https://sapl.santarem.pa.leg.br/api';
// Snapshots are refreshed weekly; keep the Redis/Postgres TTL above one week.
const TTL_SECONDS = Number(process.env.CACHE_TTL_SECONDS ?? 691200);

/**
 * Both upstreams cap traffic near 60 requests/minute. Stay well below that
 * with a serialized sliding-window limiter shared by all concurrent workers.
 */
function createMinuteLimiter(limitPerMinute: number): () => Promise<void> {
  const starts: number[] = [];
  let queue: Promise<void> = Promise.resolve();

  return () => {
    const next = queue.then(async () => {
      for (;;) {
        const now = Date.now();
        while (starts.length > 0 && (starts[0] ?? 0) <= now - 60_000) {
          starts.shift();
        }
        if (starts.length < limitPerMinute) {
          starts.push(now);
          return;
        }
        const waitMs = (starts[0] ?? now) + 60_000 - now + 50;
        await new Promise((resolve) => setTimeout(resolve, waitMs));
      }
    });
    queue = next.catch(() => undefined);
    return next;
  };
}

const waitPrefeitura = createMinuteLimiter(45);
const waitSapl = createMinuteLimiter(50);

type JsonRecord = Record<string, unknown>;

const asRecord = (value: unknown): JsonRecord =>
  typeof value === 'object' && value !== null ? (value as JsonRecord) : {};
const asArray = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const asString = (value: unknown): string =>
  typeof value === 'string' ? value : value == null ? '' : String(value);
const asNumber = (value: unknown): number => {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : 0;
};
const toHttps = (value: string): string => value.replace(/^http:\/\//i, 'https://');

type NormaOrganica = {
  id: number;
  tipo: string;
  numero: string;
  ano: number;
  data: string;
  ementa: string;
  textoIntegral: string;
  materiaId: number | null;
};

function parseMoney(value: unknown): number {
  if (typeof value === 'number') return value;
  if (typeof value !== 'string') return 0;
  const clean = value
    .replace(/\u00a0/g, ' ')
    .replace(/[^\d,.-]/g, '')
    .replace(/\./g, '')
    .replace(',', '.');
  const n = Number(clean);
  return Number.isFinite(n) ? n : 0;
}

async function fetchJson(url: string): Promise<unknown> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    if (url.startsWith(PREFEITURA)) await waitPrefeitura();
    else if (url.startsWith(SAPL)) await waitSapl();

    try {
      const response = await fetch(url, {
        headers: { accept: 'application/json', 'user-agent': 'SuaSantarem/1.0' },
        signal: AbortSignal.timeout(20_000),
      });
      if (!response.ok) {
        const error = new Error(`HTTP ${response.status} for ${url}`);
        if (response.status < 500 && response.status !== 429) throw error;
        throw error;
      }
      return (await response.json()) as unknown;
    } catch (error) {
      lastError = error;
      if (attempt === 2) break;
      if (error instanceof Error && /^HTTP 4(?!29)/.test(error.message)) break;
      await new Promise((resolve) => setTimeout(resolve, 1_200));
    }
  }
  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}

async function mapLimit<T, R>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const index = next;
      next += 1;
      results[index] = await fn(items[index] as T);
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, () => worker()),
  );
  return results;
}

function saplUrl(path: string, params: Record<string, string | number> = {}): string {
  const url = new URL(`${SAPL}/${path.replace(/^\/+/, '')}`);
  url.searchParams.set('format', 'json');
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, String(value));
  }
  return url.toString();
}

async function saplPage(
  path: string,
  params: Record<string, string | number> = {},
): Promise<{ results: JsonRecord[]; total: number }> {
  const payload = asRecord(await fetchJson(saplUrl(path, params)));
  const pagination = asRecord(payload.pagination);
  return {
    results: asArray(payload.results).map(asRecord),
    total: asNumber(pagination.total_entries),
  };
}

async function saplAll(
  path: string,
  params: Record<string, string | number> = {},
  maxPages = 5,
): Promise<{ results: JsonRecord[]; total: number }> {
  const first = await saplPage(path, { ...params, page_size: 100, page: 1 });
  const results = [...first.results];
  let page = 2;
  while (results.length < first.total && page <= maxPages) {
    const next = await saplPage(path, { ...params, page_size: 100, page });
    if (next.results.length === 0) break;
    results.push(...next.results);
    page += 1;
  }
  return { results, total: first.total };
}

const BASE_SYNC: Array<{ source: Source; path: string[] }> = [
  { source: 'transparencia', path: ['despesas'] },
  { source: 'transparencia', path: ['receitas'] },
  { source: 'transparencia', path: ['diarias'] },
];

async function syncBase(): Promise<void> {
  for (const endpoint of BASE_SYNC) {
    const label = `${endpoint.source}/${endpoint.path.join('/')}`;
    try {
      const payload = await fetchJson(`${PREFEITURA}/${endpoint.path.join('/')}`);
      await writeCache(
        `${endpoint.source}:${endpoint.path.join('/')}`,
        endpoint.source,
        endpoint.path.join('/'),
        payload,
        TTL_SECONDS,
      );
      console.log(`[sync] base ${label}`);
    } catch (error) {
      console.error(
        `[sync] base failed ${label}:`,
        error instanceof Error ? error.message : error,
      );
    }
  }
}

const RANKING_WEIGHTS = {
  faltaInjustificada: -1,
  faltaJustificada: -0.01,
  projetoApresentado: 0.7,
  projetoAprovado: 1.5,
  votacao: 0.2,
} as const;

const RANKING_METODOLOGIA =
  'Pontuação estimada = 0,2 × votações nominais + 0,7 × projetos apresentados não aprovados + 1,5 × projetos aprovados − 1 × faltas injustificadas − 0,01 × faltas justificadas. O projeto aprovado vale 1,5 no lugar de 0,7 (sem dupla contagem). São considerados apenas registros do mandato atual no SAPL: faltas justificadas são as justificativas de ausência protocoladas; faltas injustificadas são as sessões ordinárias do mandato com registro de presença na Câmara em que o vereador não tem presença nem justificativa protocolada; votações são os registros nominais de voto; projetos e PELO são as matérias de autoria do vereador nos tipos oficiais de projeto; e projetos com norma vinculada (transformados em norma) são considerados aprovados, pois o campo resultado do SAPL está vazio. É uma estimativa própria do portal, não uma nota oficial da Câmara.';

type MetricasVereador = {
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

const ORDINARY_SESSION_TYPE = 1;

const roundScore = (value: number): number => Math.round(value * 100) / 100;

async function syncVereadores(context: LeisContext | null): Promise<void> {
  if (!context) {
    throw new Error(
      'Snapshot de leis indisponível para vincular projetos e calcular o ranking.',
    );
  }

  const mandates = await saplPage('parlamentares/mandato/', {
    legislatura: 22,
    page_size: 100,
  });
  const current = mandates.results;

  const parliamentarians = new Map<number, JsonRecord>();
  for (let page = 1; page <= 2; page += 1) {
    const data = await saplPage('parlamentares/parlamentar/', {
      page_size: 100,
      page,
    });
    for (const item of data.results) {
      parliamentarians.set(asNumber(item.id), item);
    }
  }

  // materia/materialegislativa?autores= expects a base.Autor id, not the
  // parlamentar id. Map parlamentar -> autor through autor_related.value.
  const authorsByParlamentar = new Map<number, number>();
  for (let page = 1; page <= 3; page += 1) {
    const data = await saplPage('base/autor/', { page_size: 100, page });
    for (const item of data.results) {
      const related = asRecord(item.autor_related);
      const parlamentarId = asNumber(related.value ?? item.object_id);
      if (parlamentarId > 0 && asNumber(item.tipo) === 1) {
        authorsByParlamentar.set(parlamentarId, asNumber(item.id));
      }
    }
    if (data.results.length < 100) break;
  }

  // sessaoplenariapresenca has no usable date field; map current sessions
  // once so presences can be filtered to the mandate without extra pages.
  const sessionInfo = new Map<number, { date: string; tipo: number }>();
  const earliestMandateStart = current
    .map((mandate) => asString(mandate.data_inicio_mandato))
    .filter(Boolean)
    .sort()[0];
  if (!earliestMandateStart) {
    throw new Error(
      'Não foi possível determinar o início do mandato para filtrar os dados dos vereadores.',
    );
  }
  const sessions = await saplAll(
    'sessao/sessaoplenaria/',
    { data_inicio__gte: earliestMandateStart },
    20,
  );
  for (const session of sessions.results) {
    const sessionId = asNumber(session.id);
    const sessionDate = asString(session.data_inicio).slice(0, 10);
    if (sessionId > 0 && sessionDate) {
      sessionInfo.set(sessionId, {
        date: sessionDate,
        tipo: asNumber(session.tipo),
      });
    }
  }
  if (sessions.total > 0 && sessionInfo.size < sessions.total) {
    throw new Error(
      `Lista de sessões plenárias incompleta (${sessionInfo.size}/${sessions.total}); ranking não foi atualizado.`,
    );
  }
  console.log(
    `[sync] sessões plenárias desde ${earliestMandateStart}: ${sessionInfo.size}/${sessions.total}`,
  );

  async function getMandatePresenceSessions(
    parlamentarId: number,
    mandatoInicio: string,
  ): Promise<Set<number>> {
    const mandateSessionIds = Array.from(sessionInfo.entries())
      .filter(([, info]) => !mandatoInicio || info.date >= mandatoInicio)
      .map(([sessionId]) => sessionId);
    if (mandateSessionIds.length === 0) return new Set();
    const allowed = new Set(mandateSessionIds);
    let results: JsonRecord[];
    try {
      const page = await saplAll(
        'sessao/sessaoplenariapresenca/',
        {
          parlamentar: parlamentarId,
          sessao_plenaria__in: mandateSessionIds.join(','),
        },
        5,
      );
      if (page.total > page.results.length) {
        throw new Error(
          `Presenças incompletas para o parlamentar ${parlamentarId} (${page.results.length}/${page.total}).`,
        );
      }
      results = page.results;
    } catch {
      const allPresences = await saplAll(
        'sessao/sessaoplenariapresenca/',
        { parlamentar: parlamentarId },
        20,
      );
      if (allPresences.total > allPresences.results.length) {
        throw new Error(
          `Presenças incompletas para o parlamentar ${parlamentarId} (${allPresences.results.length}/${allPresences.total}).`,
        );
      }
      results = allPresences.results;
    }
    const sessionIds = new Set<number>();
    for (const presence of results) {
      const sessionId = asNumber(presence.sessao_plenaria);
      if (allowed.has(sessionId)) sessionIds.add(sessionId);
    }
    return sessionIds;
  }

  const projectTypeIds = new Set<number>(PROJECT_TYPES);
  const presenceSessionsByVereador = new Map<number, Set<number>>();
  const absenceSessionsByVereador = new Map<number, Set<number>>();
  const vereadores = await mapLimit(current, 4, async (mandate) => {
    const id = asNumber(mandate.parlamentar);
    const person = parliamentarians.get(id) ?? {};
    const authorId = authorsByParlamentar.get(id);
    const mandatoInicio = asString(mandate.data_inicio_mandato);
    const mandateStartFilter = mandatoInicio || '2025-01-01';

    const [votes, absences, rawBills, presenceSessionIds] = await Promise.all([
      saplAll('sessao/votoparlamentar/', {
        parlamentar: id,
      }),
      saplAll('sessao/justificativaausencia/', {
        parlamentar: id,
      }),
      authorId
        ? saplAll(
            'materia/materialegislativa/',
            {
              autores: authorId,
              data_apresentacao__gte: mandateStartFilter,
            },
            20,
          )
        : Promise.resolve<{ results: JsonRecord[]; total: number }>({
            results: [],
            total: 0,
          }),
      getMandatePresenceSessions(id, mandatoInicio),
    ]);

    const inMandate = (dateValue: string): boolean =>
      !mandatoInicio || !dateValue || dateValue.slice(0, 10) >= mandatoInicio;

    const allBills = rawBills.results
      .map((bill) => {
        const billId = asNumber(bill.id);
        const tipoId = asNumber(bill.tipo);
        if (billId <= 0 || !projectTypeIds.has(tipoId)) return null;
        const dataApresentacao = asString(bill.data_apresentacao);
        if (!inMandate(dataApresentacao)) return null;
        const linkedNorm = context.normaByMateria.get(billId) ?? null;
        return {
          id: billId,
          tipoId,
          numero: asNumber(bill.numero),
          ano: asNumber(bill.ano),
          tipo: PROJECT_TYPE_LABELS[tipoId] ?? `Projeto ${tipoId}`,
          ementa: asString(bill.ementa),
          dataApresentacao,
          norma: linkedNorm
            ? {
                id: linkedNorm.id,
                tipoId: linkedNorm.tipoId,
                tipo: linkedNorm.tipo,
                titulo: linkedNorm.titulo,
                numero: linkedNorm.numero,
                ano: linkedNorm.ano,
                data: linkedNorm.data,
                textoIntegral: linkedNorm.textoIntegral,
                status: linkedNorm.status,
                temas: linkedNorm.temas,
              }
            : null,
        };
      })
      .filter((bill): bill is NonNullable<typeof bill> => bill !== null)
      .sort(
        (a, b) =>
          b.dataApresentacao.localeCompare(a.dataApresentacao) ||
          b.ano - a.ano ||
          b.numero - a.numero ||
          b.id - a.id,
      );
    const bills = allBills.filter((bill) => bill.tipoId !== 13);
    const leisOrganicas = allBills.filter((bill) => bill.tipoId === 13);

    const mappedVotes = votes.results
      .map((vote) => ({
        voto: asString(vote.voto),
        dataHora: asString(vote.data_hora),
        descricao: asString(vote.__str__),
      }))
      .filter((vote) => inMandate(vote.dataHora))
      .sort((a, b) => b.dataHora.localeCompare(a.dataHora));

    const mappedAbsences = absences.results
      .map((absence) => ({
        data: asString(absence.data),
        hora: asString(absence.hora),
        observacao: asString(absence.observacao),
        anexo: asString(absence.upload_anexo),
      }))
      .filter((absence) => inMandate(absence.data))
      .sort((a, b) => `${b.data}T${b.hora}`.localeCompare(`${a.data}T${a.hora}`));

    const justifiedSessionIds = new Set<number>();
    for (const absence of absences.results) {
      if (!inMandate(asString(absence.data))) continue;
      const sessionId = asNumber(absence.sessao_plenaria);
      if (sessionId > 0) justifiedSessionIds.add(sessionId);
    }
    presenceSessionsByVereador.set(id, presenceSessionIds);
    absenceSessionsByVereador.set(id, justifiedSessionIds);

    const voteCounts: Record<string, number> = {};
    for (const vote of mappedVotes) {
      const key = vote.voto || 'Sem voto';
      voteCounts[key] = (voteCounts[key] ?? 0) + 1;
    }

    const faltasJustificadas = mappedAbsences.length;
    const votacoes = mappedVotes.length;
    const projetosApresentados = allBills.length;
    const projetosAprovados = allBills.filter((bill) => bill.norma !== null).length;
    const projetosNaoAprovados = projetosApresentados - projetosAprovados;
    const pontosFaltasJustificadas = roundScore(
      faltasJustificadas * RANKING_WEIGHTS.faltaJustificada,
    );
    const pontosProjetos = roundScore(
      projetosNaoAprovados * RANKING_WEIGHTS.projetoApresentado,
    );
    const pontosAprovados = roundScore(
      projetosAprovados * RANKING_WEIGHTS.projetoAprovado,
    );
    const pontosVotacoes = roundScore(votacoes * RANKING_WEIGHTS.votacao);
    const metricas: MetricasVereador = {
      faltasJustificadas,
      faltasInjustificadas: 0,
      projetosApresentados,
      projetosAprovados,
      projetosNaoAprovados,
      votacoes,
      pontosFaltasJustificadas,
      pontosFaltasInjustificadas: 0,
      pontosProjetos,
      pontosAprovados,
      pontosVotacoes,
      pontuacao: 0,
    };

    return {
      id,
      nome: asString(person.nome_parlamentar) || asString(mandate.__str__).replace(/ 20ª.*$/, ''),
      nomeCompleto: asString(person.nome_completo),
      foto: toHttps(asString(person.fotografia)),
      email: asString(person.email),
      telefone: asString(person.telefone),
      profissao: asString(person.profissao),
      votosRecebidos: mandate.votos_recebidos == null ? null : asNumber(mandate.votos_recebidos),
      mandatoInicio,
      mandatoFim: asString(mandate.data_fim_mandato),
      autorId: authorId ?? null,
      votosTotal: mappedVotes.length,
      votosPorTipo: voteCounts,
      votos: mappedVotes,
      presencasTotal: presenceSessionIds.size,
      ausenciasTotal: mappedAbsences.length,
      ausencias: mappedAbsences,
      projetosTotal: bills.length,
      projetos: bills,
      leisOrganicasTotal: leisOrganicas.length,
      leisOrganicas,
      metricas,
      posicaoRanking: null as number | null,
    };
  });

  // Only sessions with recorded attendance count as available sessions. This
  // avoids charging everyone for scheduled/cancelled sessions missing data.
  const sessionsWithAttendance = new Set<number>();
  for (const sessionIds of presenceSessionsByVereador.values()) {
    for (const sessionId of sessionIds) {
      if (sessionInfo.has(sessionId)) sessionsWithAttendance.add(sessionId);
    }
  }

  for (const vereador of vereadores) {
    const presenceSet =
      presenceSessionsByVereador.get(vereador.id) ?? new Set<number>();
    const absenceSet =
      absenceSessionsByVereador.get(vereador.id) ?? new Set<number>();
    let faltasInjustificadas = 0;
    for (const sessionId of sessionsWithAttendance) {
      const info = sessionInfo.get(sessionId);
      if (!info || info.tipo !== ORDINARY_SESSION_TYPE) continue;
      if (vereador.mandatoInicio && info.date < vereador.mandatoInicio) continue;
      if (presenceSet.has(sessionId) || absenceSet.has(sessionId)) continue;
      faltasInjustificadas += 1;
    }
    const pontosFaltasInjustificadas = roundScore(
      faltasInjustificadas * RANKING_WEIGHTS.faltaInjustificada,
    );
    vereador.metricas.faltasInjustificadas = faltasInjustificadas;
    vereador.metricas.pontosFaltasInjustificadas = pontosFaltasInjustificadas;
    vereador.metricas.pontuacao = roundScore(
      vereador.metricas.pontosFaltasJustificadas +
        pontosFaltasInjustificadas +
        vereador.metricas.pontosProjetos +
        vereador.metricas.pontosAprovados +
        vereador.metricas.pontosVotacoes,
    );
  }

  const ranked = [...vereadores].sort(
    (a, b) =>
      b.metricas.pontuacao - a.metricas.pontuacao ||
      b.metricas.projetosAprovados - a.metricas.projetosAprovados ||
      b.metricas.projetosApresentados - a.metricas.projetosApresentados ||
      b.metricas.votacoes - a.metricas.votacoes ||
      a.metricas.faltasInjustificadas - b.metricas.faltasInjustificadas ||
      a.metricas.faltasJustificadas - b.metricas.faltasJustificadas ||
      a.nome.localeCompare(b.nome, 'pt-BR'),
  );
  const posicaoById = new Map<number, number>();
  ranked.forEach((vereador, index) => posicaoById.set(vereador.id, index + 1));
  for (const vereador of vereadores) {
    vereador.posicaoRanking = posicaoById.get(vereador.id) ?? null;
  }
  const ranking = ranked.map((vereador, index) => ({
    posicao: index + 1,
    vereadorId: vereador.id,
    nome: vereador.nome,
    foto: vereador.foto,
    presencasTotal: vereador.presencasTotal,
    pontuacao: vereador.metricas.pontuacao,
    metricas: vereador.metricas,
  }));

  const atualizadoEm = new Date().toISOString();
  await writeCache(
    'mvp:vereadores',
    'sapl',
    'vereadores',
    {
      atualizadoEm,
      legislatura: '20ª (2025 - 2028)',
      total: vereadores.length,
      vereadores,
      normasOrganicas: context.normasOrganicas,
      normasOrganicasTotal: context.normasOrganicas.length,
      ranking,
      rankingPesos: RANKING_WEIGHTS,
      rankingMetodologia: RANKING_METODOLOGIA,
      rankingAtualizadoEm: atualizadoEm,
    },
    TTL_SECONDS,
  );
  console.log(
    `[sync] mvp vereadores (${vereadores.length}, ${context.normasOrganicas.length} normas organicas, top5: ${ranking
      .slice(0, 5)
      .map((item) => `${item.posicao}º ${item.nome} ${item.pontuacao}`)
      .join(' | ')})`,
  );
}

async function syncPrefeito(): Promise<void> {
  let authorities: JsonRecord[] = [];
  try {
    const payload = asRecord(
      await fetchJson(
        `${PREFEITURA}/portal/publicacoes/documentos/estrutura-organizacional-lista-de-autoridades/exercicio/2025`,
      ),
    );
    authorities = asArray(payload.data)
      .map(asRecord)
      .map((item) => {
        const document = asRecord(item.document);
        return {
          title: asString(document.title) || 'Lista de autoridades',
          description: asString(document.description).trim(),
          publicationAt: asString(document.publication_at),
          url: asString(document.url),
        };
      })
      .filter((item) => item.url);
  } catch (error) {
    console.warn(
      '[sync] autoridades unavailable:',
      error instanceof Error ? error.message : error,
    );
  }

  await writeCache(
    'mvp:prefeito',
    'transparencia',
    'prefeito',
    {
      atualizadoEm: new Date().toISOString(),
      agendaDisponivel: false,
      agendaObservacao:
        'A API oficial do Portal da Transparência não disponibiliza a agenda do prefeito (retorna 404).',
      autoridades: authorities,
    },
    TTL_SECONDS,
  );
  console.log('[sync] mvp prefeito');
}

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
const MONTH_LABELS = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

async function syncAnnualSpending(): Promise<
  Array<{
    year: number;
    paid: number;
    effort: number;
    settle: number;
    budgetUpdated: number;
    months: Array<{ month: number; label: string; paid: number; effort: number; settle: number }>;
  }>
> {
  const years = [2025, 2026];
  const result: Array<{
    year: number;
    paid: number;
    effort: number;
    settle: number;
    budgetUpdated: number;
    months: Array<{ month: number; label: string; paid: number; effort: number; settle: number }>;
  }> = [];

  for (const year of years) {
    let paid = 0;
    let effort = 0;
    let settle = 0;
    let budgetUpdated = 0;
    const months: Array<{
      month: number;
      label: string;
      paid: number;
      effort: number;
      settle: number;
    }> = [];

    for (let index = 0; index < MONTHS.length; index += 1) {
      try {
        const payload = asRecord(
          await fetchJson(`${PREFEITURA}/despesas/${year}/${MONTHS[index]}`),
        );
        const meta = asRecord(payload.meta);
        const monthPaid = parseMoney(meta.paid_amount);
        const monthEffort = parseMoney(meta.effort_amount);
        const monthSettle = parseMoney(meta.settle_amount);
        paid += monthPaid;
        effort += monthEffort;
        settle += monthSettle;
        budgetUpdated += parseMoney(meta.budget_updated);
        months.push({
          month: index + 1,
          label: MONTH_LABELS[index] ?? String(index + 1),
          paid: monthPaid,
          effort: monthEffort,
          settle: monthSettle,
        });
      } catch {
        // Months without published data are ignored.
      }
    }

    result.push({ year, paid, effort, settle, budgetUpdated, months });
    console.log(`[sync] annual ${year} paid=${paid.toFixed(2)}`);
  }

  return result;
}

async function syncGastos(): Promise<void> {
  const years = await syncAnnualSpending();
  const yearsSorted = [...years].sort((a, b) => a.year - b.year);
  const comparison = yearsSorted.map((item, index) => {
    const previous = index > 0 ? yearsSorted[index - 1] : undefined;
    const diff = previous ? item.paid - previous.paid : null;
    return {
      year: item.year,
      paid: item.paid,
      effort: item.effort,
      settle: item.settle,
      budgetUpdated: item.budgetUpdated,
      partial: item.year === new Date().getFullYear(),
      diffPaid: diff,
      diffPercent:
        previous && previous.paid > 0 && diff !== null
          ? (diff / previous.paid) * 100
          : null,
    };
  });

  await writeCache(
    'mvp:gastos-anuais',
    'transparencia',
    'gastos-anuais',
    {
      atualizadoEm: new Date().toISOString(),
      anos: comparison,
      meses: years,
      observacao:
        'Valores pagos/empenhados/liquidados somados a partir das metas mensais oficiais. O ano corrente pode estar parcial.',
    },
    TTL_SECONDS,
  );

  let latestUnits: JsonRecord[] = [];
  let latestMeta: JsonRecord = {};
  const comprovantes: Array<{
    unidadeId: string;
    unidadeName: string;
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
  }> = [];
  const seenComprovantes = new Set<string>();
  const now = new Date();
  const referenceYear = now.getFullYear();
  const referenceMonthIndex = now.getMonth();
  const referenceMonth = MONTHS[referenceMonthIndex] ?? 'December';
  const referenceMonthLabel = MONTH_LABELS[referenceMonthIndex] ?? 'Dezembro';
  const MAX_COMPROVANTES = 60;

  try {
    const monthPayload = asRecord(
      await fetchJson(`${PREFEITURA}/despesas/${referenceYear}/${referenceMonth}`),
    );
    latestMeta = asRecord(monthPayload.meta);
    const units = asArray(monthPayload.data)
      .map(asRecord)
      .map((unit) => ({
        id: asString(unit.id),
        name: asString(unit.name),
        paid: parseMoney(unit.paid_amount),
        settle: parseMoney(unit.settle_amount),
        effort: parseMoney(unit.effort_amount),
        budgetUpdated: parseMoney(unit.budget_updated),
      }))
      .sort((a, b) => b.paid - a.paid);
    latestUnits = units.slice(0, 15);

    const topUnits = units.filter((unit) => unit.paid > 0).slice(0, 5);
    for (const unit of topUnits) {
      if (comprovantes.length >= MAX_COMPROVANTES) break;
      let unitPayload: JsonRecord;
      try {
        unitPayload = asRecord(
          await fetchJson(
            `${PREFEITURA}/despesas/${referenceYear}/${referenceMonth}/${unit.id}`,
          ),
        );
      } catch (error) {
        console.warn(
          `[sync] empenhos da unidade ${unit.id} unavailable:`,
          error instanceof Error ? error.message : error,
        );
        continue;
      }

      const empenhos = asArray(unitPayload.data)
        .map(asRecord)
        .map((empenho) => ({
          id: asString(empenho.id),
          numeroEmpenho: asString(empenho.numero_empenho),
          favorecido: asString(empenho.favorecido),
          natureza: asString(empenho.natureza),
          dataEmpenho: asString(empenho.data_empenho),
          valorEmpenhado: parseMoney(empenho.valor_empenhado),
          valorPago: parseMoney(empenho.valor_pago),
          link: asString(empenho.link),
        }))
        .filter((empenho) => empenho.link);
      const paidEmpenhos = empenhos.filter((empenho) => empenho.valorPago > 0);
      const candidates = (
        paidEmpenhos.length > 0
          ? paidEmpenhos
          : empenhos.filter((empenho) => empenho.valorEmpenhado > 0)
      )
        .sort(
          (a, b) =>
            b.valorPago - a.valorPago || b.valorEmpenhado - a.valorEmpenhado,
        )
        .slice(0, 8);

      const paymentsByEmpenho = await mapLimit(
        candidates,
        2,
        async (empenho) => {
          try {
            const paymentPayload = asRecord(
              await fetchJson(
                `${empenho.link.replace(/\/+$/, '')}/pagamentos`,
              ),
            );
            return asArray(paymentPayload.data)
              .map(asRecord)
              .filter((payment) => asString(payment.order))
              .map((payment) => ({
                unidadeId: unit.id,
                unidadeName: unit.name,
                empenhoId: empenho.id,
                numeroEmpenho: empenho.numeroEmpenho,
                favorecido: empenho.favorecido,
                natureza: empenho.natureza,
                dataEmpenho: empenho.dataEmpenho,
                valorEmpenhado: empenho.valorEmpenhado,
                valorPago: empenho.valorPago,
                dataPagamento: asString(payment.data_pagamento),
                valorPagamento: parseMoney(payment.valor),
                fornecedorPagamento: asString(payment.fornecedor),
                comprovanteUrl: asString(payment.order),
              }));
          } catch (error) {
            console.warn(
              `[sync] pagamentos do empenho ${empenho.id} unavailable:`,
              error instanceof Error ? error.message : error,
            );
            return [];
          }
        },
      );

      for (const item of paymentsByEmpenho.flat()) {
        if (
          item.comprovanteUrl &&
          !seenComprovantes.has(item.comprovanteUrl) &&
          comprovantes.length < MAX_COMPROVANTES
        ) {
          seenComprovantes.add(item.comprovanteUrl);
          comprovantes.push(item);
        }
      }
    }
  } catch (error) {
    console.warn(
      '[sync] resumo de gastos unavailable:',
      error instanceof Error ? error.message : error,
    );
  }

  await writeCache(
    'mvp:gastos',
    'transparencia',
    'gastos',
    {
      atualizadoEm: new Date().toISOString(),
      ano: referenceYear,
      mes: referenceMonthLabel,
      meta: {
        paid: parseMoney(latestMeta.paid_amount),
        effort: parseMoney(latestMeta.effort_amount),
        settle: parseMoney(latestMeta.settle_amount),
        total: asNumber(latestMeta.total),
      },
      unidades: latestUnits,
      comprovantes,
      fonte: 'https://transparencia.santarem.pa.gov.br/base-de-dados-abertos',
    },
    TTL_SECONDS,
  );
  console.log(`[sync] mvp gastos (${latestUnits.length} unidades, ${comprovantes.length} comprovantes)`);
}

function mapLicitacao(item: JsonRecord): JsonRecord {
  const attachments = asArray(item.attachments)
    .map(asRecord)
    .map((attachment) => ({
      title: asString(attachment.title),
      url: asString(attachment.url),
      tipo: asString(asRecord(attachment.type).label),
    }))
    .filter((attachment) => attachment.url);
  const category = asRecord(item.category);
  return {
    id: asNumber(item.id),
    numero: asString(item.number),
    titulo: asString(item.title),
    objeto: asString(item.view_object) || asString(item.object),
    publicacao: asString(item.publication),
    status: asString(item.view_status),
    abertura: asString(item.opening),
    local: asString(item.place),
    categoria: asString(category.label),
    anexos: attachments,
  };
}

function mapContrato(item: JsonRecord, year: number): JsonRecord {
  const favored = asRecord(item.favored);
  const bidding = asRecord(item.bidding);
  return {
    id: asNumber(item.id),
    ano: year,
    numero: asString(item.number),
    descricao: asString(item.description),
    url: asString(item.url),
    valor: parseMoney(item.amount),
    favorecido: asString(favored.name),
    cpfCnpj: asString(favored.cpf_cnpj),
    licitacao: asString(bidding.label),
    inicioVigencia: asString(item.validity_start),
    fimVigencia: asString(item.validity_end),
  };
}

async function syncLicitacoes(): Promise<void> {
  const licitacoes: JsonRecord[] = [];
  for (const month of [12, 11, 10]) {
    try {
      const payload = asRecord(
        await fetchJson(
          `${PREFEITURA}/portal/licitacao-contratos-convenios/exercicio/2026/${month}`,
        ),
      );
      licitacoes.push(...asArray(payload.data).map(asRecord).map(mapLicitacao));
    } catch (error) {
      console.warn(
        `[sync] licitacoes 2026/${month} unavailable:`,
        error instanceof Error ? error.message : error,
      );
    }
  }

  const contratos: JsonRecord[] = [];
  for (const year of [2026, 2025]) {
    try {
      const payload = asRecord(
        await fetchJson(
          `${PREFEITURA}/portal/licitacao-contratos-convenios/contratos/exercicio/${year}`,
        ),
      );
      contratos.push(...asArray(payload.data).map(asRecord).map((item) => mapContrato(item, year)));
    } catch (error) {
      console.warn(
        `[sync] contratos ${year} unavailable:`,
        error instanceof Error ? error.message : error,
      );
    }
  }

  await writeCache(
    'mvp:licitacoes',
    'transparencia',
    'licitacoes',
    {
      atualizadoEm: new Date().toISOString(),
      licitacoes,
      contratos,
      fonte: 'https://transparencia.santarem.pa.gov.br/licitacao-contratos-convenios',
    },
    TTL_SECONDS,
  );
  console.log(`[sync] mvp licitacoes (${licitacoes.length} licitações, ${contratos.length} contratos)`);
}


const NORM_TYPE_LABELS: Record<number, string> = {
  1: 'Lei Ordinária',
  2: 'Lei Complementar',
  3: 'Lei Orgânica',
  4: 'Emenda à Lei Orgânica',
  6: 'Decreto do Executivo',
  11: 'Decreto Municipal',
  12: 'Resolução',
  13: 'Decreto Legislativo',
  14: 'Regimento Interno',
};
const NORM_TYPES = [1, 2, 3, 4, 6, 11, 12, 13, 14] as const;

const PROJECT_TYPE_LABELS: Record<number, string> = {
  1: 'Projeto de Lei Ordinária',
  2: 'Projeto de Resolução',
  5: 'Projeto de Lei Complementar',
  6: 'Projeto de Decreto Legislativo',
  13: 'Projeto de Emenda à Lei Orgânica',
  14: 'Ante-Projeto de Lei',
  16: 'Projeto de Lei de Terras',
  22: 'Projeto de Decreto Legislativo Financeiro',
};
const PROJECT_TYPES = [1, 2, 5, 6, 13, 14, 16, 22] as const;

const REVOKING_RELATION_TYPES = new Set([2, 4, 11, 12]);
const ALTERING_RELATION_TYPES = new Set([1, 3, 10, 13]);

type StatusNorma = 'vigente' | 'alterada' | 'revogada';

type NormaRevogadora = {
  id: number;
  titulo: string;
  data: string;
  textoIntegral: string;
};

type NormaSync = {
  id: number;
  tipoId: number;
  tipo: string;
  numero: string;
  ano: number;
  data: string;
  ementa: string;
  textoIntegral: string;
  temas: string[];
  materiaId: number | null;
  status: StatusNorma;
  revogadaPor: NormaRevogadora[];
};

type LeisContext = {
  normaByMateria: Map<
    number,
    {
      id: number;
      titulo: string;
      tipoId: number;
      tipo: string;
      numero: string;
      ano: number;
      data: string;
      textoIntegral: string;
      status: StatusNorma;
      temas: string[];
    }
  >;
  normasOrganicas: NormaOrganica[];
};

function formatNumero(raw: string): string {
  const trimmed = raw.trim();
  if (/^\d{5,}$/.test(trimmed)) {
    return new Intl.NumberFormat('pt-BR').format(Number(trimmed));
  }
  return trimmed;
}

function normaTitulo(tipoIdOrLabel: number | string, numero: string, ano: number): string {
  const label =
    typeof tipoIdOrLabel === 'number'
      ? NORM_TYPE_LABELS[tipoIdOrLabel] ?? `Norma ${tipoIdOrLabel}`
      : tipoIdOrLabel;
  const number = formatNumero(numero);
  return ano > 0 ? `${label} nº ${number}/${ano}` : `${label} nº ${number}`;
}

async function syncLeis(): Promise<LeisContext> {
  const themePage = await saplPage('norma/assuntonorma/', { page_size: 100 });
  const themeNames = new Map<number, string>();
  for (const item of themePage.results) {
    const id = asNumber(item.id);
    const name = asString(item.assunto).trim() || asString(item.descricao).trim();
    if (id > 0 && name) themeNames.set(id, name);
  }

  const rawNorms: Array<{ tipoId: number; raw: JsonRecord }> = [];
  for (const tipoId of NORM_TYPES) {
    const page = await saplAll('norma/normajuridica/', { tipo: tipoId }, 200);
    for (const raw of page.results) rawNorms.push({ tipoId, raw });
    console.log(`[sync] normas tipo ${tipoId}: ${page.results.length}/${page.total}`);
  }

  const normas: NormaSync[] = [];
  const normaById = new Map<number, NormaSync>();

  for (const { tipoId, raw } of rawNorms) {
    const id = asNumber(raw.id);
    if (id <= 0) continue;
    const numero = asString(raw.numero).trim();
    const ano = asNumber(raw.ano) || Number(asString(raw.data).slice(0, 4)) || 0;
    const temas = Array.from(
      new Set(
        asArray(raw.assuntos)
          .map((value) => themeNames.get(asNumber(value)))
          .filter((value): value is string => Boolean(value)),
      ),
    ).sort((a, b) => a.localeCompare(b, 'pt-BR'));
    const materiaId =
      raw.materia == null ? null : asNumber(raw.materia) || null;

    const norma: NormaSync = {
      id,
      tipoId,
      tipo: NORM_TYPE_LABELS[tipoId] ?? `Norma ${tipoId}`,
      numero,
      ano,
      data: asString(raw.data),
      ementa: asString(raw.ementa).trim(),
      textoIntegral: toHttps(asString(raw.texto_integral).trim()),
      temas,
      materiaId,
      status: 'vigente',
      revogadaPor: [],
    };
    normas.push(norma);
    normaById.set(id, norma);
  }

  const relationsPage = await saplAll('norma/normarelacionada/', {}, 20);
  const alteredTargets = new Set<number>();
  const revokedBy = new Map<number, Map<number, NormaRevogadora>>();

  for (const relation of relationsPage.results) {
    const relationType = asNumber(relation.tipo_vinculo);
    const principalId = asNumber(relation.norma_principal);
    const relatedId = asNumber(relation.norma_relacionada);
    if (relationType <= 0 || principalId <= 0 || relatedId <= 0) continue;

    if (ALTERING_RELATION_TYPES.has(relationType) && normaById.has(relatedId)) {
      alteredTargets.add(relatedId);
    }

    if (REVOKING_RELATION_TYPES.has(relationType) && normaById.has(relatedId)) {
      const principal = normaById.get(principalId);
      const summary: NormaRevogadora = principal
        ? {
            id: principal.id,
            titulo: normaTitulo(principal.tipoId, principal.numero, principal.ano),
            data: principal.data,
            textoIntegral: principal.textoIntegral,
          }
        : {
            id: principalId,
            titulo: `Norma nº ${principalId}`,
            data: '',
            textoIntegral: '',
          };
      const entries = revokedBy.get(relatedId) ?? new Map<number, NormaRevogadora>();
      if (!entries.has(principalId)) entries.set(principalId, summary);
      revokedBy.set(relatedId, entries);
    }
  }

  for (const norma of normas) {
    const revokers = revokedBy.get(norma.id);
    if (revokers && revokers.size > 0) {
      norma.status = 'revogada';
      norma.revogadaPor = Array.from(revokers.values()).sort(
        (a, b) => b.data.localeCompare(a.data) || b.id - a.id,
      );
    } else if (alteredTargets.has(norma.id)) {
      norma.status = 'alterada';
    }
  }

  normas.sort(
    (a, b) =>
      b.data.localeCompare(a.data) || b.ano - a.ano || b.id - a.id,
  );

  const totalVigentes = normas.filter((norma) => norma.status === 'vigente').length;
  const totalAlteradas = normas.filter((norma) => norma.status === 'alterada').length;
  const totalRevogadas = normas.filter((norma) => norma.status === 'revogada').length;
  const temas = Array.from(new Set(normas.flatMap((norma) => norma.temas))).sort(
    (a, b) => a.localeCompare(b, 'pt-BR'),
  );
  const anos = Array.from(
    new Set(normas.map((norma) => norma.ano).filter((ano) => ano > 0)),
  ).sort((a, b) => b - a);
  const observacao =
    'A situação "alterada" ou "revogada" é derivada das relações oficiais de normas do SAPL (revogação, suspensão ou inconstitucionalidade integral e alteração). O SAPL pode não registrar todas as revogações; normas sem relação registrada aparecem como vigentes. Os temas seguem a taxonomia oficial de assuntos do SAPL; normas sem assunto aparecem como "Sem tema informado".';

  await writeCache(
    'mvp:leis',
    'sapl',
    'leis',
    {
      atualizadoEm: new Date().toISOString(),
      totalNormas: normas.length,
      totalVigentes,
      totalAlteradas,
      totalRevogadas,
      normas,
      temas,
      anos,
      observacao,
    },
    TTL_SECONDS,
  );
  console.log(
    `[sync] mvp leis (${normas.length} normas: ${totalVigentes} vigentes, ${totalAlteradas} alteradas, ${totalRevogadas} revogadas)`,
  );

  const normaByMateria: LeisContext['normaByMateria'] = new Map();
  for (const norma of normas) {
    if (!norma.materiaId || normaByMateria.has(norma.materiaId)) continue;
    normaByMateria.set(norma.materiaId, {
      id: norma.id,
      titulo: normaTitulo(norma.tipoId, norma.numero, norma.ano),
      tipoId: norma.tipoId,
      tipo: norma.tipo,
      numero: norma.numero,
      ano: norma.ano,
      data: norma.data,
      textoIntegral: norma.textoIntegral,
      status: norma.status,
      temas: norma.temas,
    });
  }

  const normasOrganicas: NormaOrganica[] = normas
    .filter((norma) => norma.tipoId === 3 || norma.tipoId === 4)
    .map((norma) => ({
      id: norma.id,
      tipo: norma.tipo,
      numero: norma.numero,
      ano: norma.ano,
      data: norma.data,
      ementa: norma.ementa,
      textoIntegral: norma.textoIntegral,
      materiaId: norma.materiaId,
    }));

  return { normaByMateria, normasOrganicas };
}

async function syncProjetos(context: LeisContext | null): Promise<void> {
  if (!context) {
    throw new Error('Snapshot de leis indisponível para vincular os projetos.');
  }

  const rawProjects: Array<{ tipoId: number; raw: JsonRecord }> = [];
  for (const tipoId of PROJECT_TYPES) {
    const page = await saplAll('materia/materialegislativa/', { tipo: tipoId }, 500);
    for (const raw of page.results) rawProjects.push({ tipoId, raw });
    console.log(`[sync] projetos tipo ${tipoId}: ${page.results.length}/${page.total}`);
  }

  const projetos = rawProjects
    .map(({ tipoId, raw }) => {
      const id = asNumber(raw.id);
      if (id <= 0) return null;
      const linkedNorm = context.normaByMateria.get(id) ?? null;
      const emTramitacao = Boolean(raw.em_tramitacao);
      const situacao: 'transformado' | 'tramitando' | 'encerrado' = linkedNorm
        ? 'transformado'
        : emTramitacao
          ? 'tramitando'
          : 'encerrado';

      return {
        id,
        tipoId,
        tipo: PROJECT_TYPE_LABELS[tipoId] ?? `Projeto ${tipoId}`,
        numero: asNumber(raw.numero),
        ano: asNumber(raw.ano),
        data: asString(raw.data_apresentacao),
        ementa: asString(raw.ementa).trim(),
        textoOriginal: toHttps(asString(raw.texto_original).trim()),
        emTramitacao,
        situacao,
        observacao: asString(raw.observacao).trim(),
        temas: linkedNorm ? linkedNorm.temas : [],
        norma: linkedNorm
          ? {
              id: linkedNorm.id,
              tipoId: linkedNorm.tipoId,
              titulo: linkedNorm.titulo,
              data: linkedNorm.data,
              textoIntegral: linkedNorm.textoIntegral,
              status: linkedNorm.status,
            }
          : null,
      };
    })
    .filter((projeto): projeto is NonNullable<typeof projeto> => projeto !== null)
    .sort(
      (a, b) =>
        b.data.localeCompare(a.data) ||
        b.ano - a.ano ||
        b.numero - a.numero ||
        b.id - a.id,
    );

  const totalTransformados = projetos.filter((item) => item.situacao === 'transformado').length;
  const totalEmTramitacao = projetos.filter((item) => item.situacao === 'tramitando').length;
  const totalForaTramitacao = projetos.filter((item) => item.situacao === 'encerrado').length;
  const temas = Array.from(new Set(projetos.flatMap((item) => item.temas))).sort(
    (a, b) => a.localeCompare(b, 'pt-BR'),
  );
  const anos = Array.from(
    new Set(projetos.map((item) => item.ano).filter((ano) => ano > 0)),
  ).sort((a, b) => b - a);
  const observacao =
    'A situação dos projetos é derivada dos campos oficiais do SAPL: projetos com norma vinculada aparecem como "Transformado em norma"; os marcados como em tramitação aparecem como "Em tramitação"; os demais aparecem como "Fora de tramitação" (sem norma vinculada no SAPL). O campo resultado do SAPL está vazio para todos os projetos. Os temas de projetos usam os assuntos oficiais da norma vinculada, quando houver.';

  await writeCache(
    'mvp:projetos',
    'sapl',
    'projetos',
    {
      atualizadoEm: new Date().toISOString(),
      total: projetos.length,
      totalTransformados,
      totalEmTramitacao,
      totalForaTramitacao,
      projetos,
      temas,
      anos,
      observacao,
    },
    TTL_SECONDS,
  );
  console.log(
    `[sync] mvp projetos (${projetos.length}: ${totalTransformados} transformados, ${totalEmTramitacao} em tramitação, ${totalForaTramitacao} fora de tramitação)`,
  );
}

let failed = false;

async function step(name: string, fn: () => Promise<void>): Promise<void> {
  try {
    await fn();
  } catch (error) {
    failed = true;
    console.error(
      `[sync] ${name} failed:`,
      error instanceof Error ? error.message : error,
    );
  }
}

await step('base', syncBase);
await step('gastos', syncGastos);
await step('prefeito', syncPrefeito);
await step('licitacoes', syncLicitacoes);
let leisContext: LeisContext | null = null;
await step('leis', async () => {
  leisContext = await syncLeis();
});
await step('vereadores', async () => {
  await syncVereadores(leisContext);
});
await step('projetos', async () => {
  await syncProjetos(leisContext);
});

await Promise.allSettled([closePool(), closeRedis()]);
process.exit(failed ? 1 : 0);
