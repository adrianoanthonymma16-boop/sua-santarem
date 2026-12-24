import { writeCache } from '../server/cache.js';
import { closePool } from '../server/db.js';
import { closeRedis } from '../server/redis.js';
import type { Source } from '../server/santarem.js';

const PREFEITURA = 'https://transparencia.santarem.pa.gov.br/api/v1';
const SAPL = 'https://sapl.santarem.pa.leg.br/api';
const TTL_SECONDS = Number(process.env.CACHE_TTL_SECONDS ?? 3600);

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
): Promise<{ results: JsonRecord[]; total: number }> {
  const first = await saplPage(path, { ...params, page_size: 100, page: 1 });
  const results = [...first.results];
  let page = 2;
  while (results.length < first.total && page <= 5) {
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

const BILL_TYPES: Array<{ id: number; label: string }> = [
  { id: 1, label: 'Projeto de Lei Ordinária' },
  { id: 5, label: 'Projeto de Lei Complementar' },
];
const ORGANIC_BILL_TYPE = {
  id: 13,
  label: 'Projeto de Emenda à Lei Orgânica',
};

async function syncVereadores(): Promise<void> {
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

  const organicNormTypes = [
    { id: 3, label: 'Lei Orgânica' },
    { id: 4, label: 'Emenda à Lei Orgânica' },
  ];
  const organicNormPages = await Promise.all(
    organicNormTypes.map((type) =>
      saplAll('norma/normajuridica/', { tipo: type.id })
        .then((page) => ({ type, page }))
        .catch(() => ({ type, page: { results: [], total: 0 } })),
    ),
  );
  const normasOrganicas: NormaOrganica[] = organicNormPages
    .flatMap(({ type, page }) =>
      page.results.map((norm) => ({
        id: asNumber(norm.id),
        tipo: type.label,
        numero: asString(norm.numero),
        ano: asNumber(norm.ano),
        data: asString(norm.data),
        ementa: asString(norm.ementa),
        textoIntegral: toHttps(asString(norm.texto_integral)),
        materiaId: norm.materia == null ? null : asNumber(norm.materia),
      })),
    )
    .filter((norm) => norm.id > 0);
  const normaByMateria = new Map<number, NormaOrganica>();
  for (const norma of normasOrganicas) {
    if (norma.materiaId) normaByMateria.set(norma.materiaId, norma);
  }
  normasOrganicas.sort(
    (a, b) => b.data.localeCompare(a.data) || b.ano - a.ano || b.id - a.id,
  );

  const vereadores = await mapLimit(current, 4, async (mandate) => {
    const id = asNumber(mandate.parlamentar);
    const person = parliamentarians.get(id) ?? {};
    const authorId = authorsByParlamentar.get(id);
    const mandatoInicio = asString(mandate.data_inicio_mandato);

    const [votes, presences, absences] = await Promise.all([
      saplAll('sessao/votoparlamentar/', {
        parlamentar: id,
      }).catch(() => ({ results: [], total: 0 })),
      saplPage('sessao/sessaoplenariapresenca/', {
        parlamentar: id,
        page_size: 10,
      }).catch(() => ({ results: [], total: 0 })),
      saplAll('sessao/justificativaausencia/', {
        parlamentar: id,
      }).catch(() => ({ results: [], total: 0 })),
    ]);

    const billTypes = [...BILL_TYPES, ORGANIC_BILL_TYPE];
    const billPages = authorId
      ? await Promise.all(
          billTypes.map((type) =>
            saplAll('materia/materialegislativa/', {
              autores: authorId,
              tipo: type.id,
            })
              .then((page) => ({ type, page }))
              .catch(() => ({ type, page: { results: [], total: 0 } })),
          ),
        )
      : [];

    const allBills = billPages
      .flatMap(({ type, page }) =>
        page.results.map((bill) => ({
          id: asNumber(bill.id),
          numero: asNumber(bill.numero),
          ano: asNumber(bill.ano),
          tipo: type.label,
          ementa: asString(bill.ementa),
          dataApresentacao: asString(bill.data_apresentacao),
          norma: normaByMateria.get(asNumber(bill.id)) ?? null,
        })),
      )
      .filter((bill) =>
        mandatoInicio
          ? !bill.dataApresentacao || bill.dataApresentacao >= mandatoInicio
          : bill.ano >= 2025,
      );
    allBills.sort((a, b) => b.ano - a.ano || b.numero - a.numero);
    const bills = allBills.filter((bill) => bill.tipo !== ORGANIC_BILL_TYPE.label);
    const leisOrganicas = allBills.filter((bill) => bill.tipo === ORGANIC_BILL_TYPE.label);

    const mappedVotes = votes.results
      .map((vote) => ({
        voto: asString(vote.voto),
        dataHora: asString(vote.data_hora),
        descricao: asString(vote.__str__),
      }))
      .sort((a, b) => b.dataHora.localeCompare(a.dataHora));

    const mappedAbsences = absences.results
      .map((absence) => ({
        data: asString(absence.data),
        hora: asString(absence.hora),
        observacao: asString(absence.observacao),
        anexo: asString(absence.upload_anexo),
      }))
      .sort((a, b) => `${b.data}T${b.hora}`.localeCompare(`${a.data}T${a.hora}`));

    const voteCounts: Record<string, number> = {};
    for (const vote of mappedVotes) {
      const key = vote.voto || 'Sem voto';
      voteCounts[key] = (voteCounts[key] ?? 0) + 1;
    }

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
      votosTotal: votes.total,
      votosPorTipo: voteCounts,
      votos: mappedVotes,
      presencasTotal: presences.total,
      ausenciasTotal: absences.total,
      ausencias: mappedAbsences,
      projetosTotal: bills.length,
      projetos: bills,
      leisOrganicasTotal: leisOrganicas.length,
      leisOrganicas,
    };
  });

  await writeCache(
    'mvp:vereadores',
    'sapl',
    'vereadores',
    {
      atualizadoEm: new Date().toISOString(),
      legislatura: '20ª (2025 - 2028)',
      total: vereadores.length,
      vereadores,
      normasOrganicas,
      normasOrganicasTotal: normasOrganicas.length,
    },
    TTL_SECONDS,
  );
  console.log(
    `[sync] mvp vereadores (${vereadores.length}, ${normasOrganicas.length} normas organicas)`,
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
await step('vereadores', syncVereadores);
await step('prefeito', syncPrefeito);
await step('licitacoes', syncLicitacoes);

await Promise.allSettled([closePool(), closeRedis()]);
process.exit(failed ? 1 : 0);
