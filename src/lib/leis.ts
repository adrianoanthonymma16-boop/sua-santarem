import type {
  NormaMunicipal,
  ProjetoApresentado,
  SituacaoProjeto,
  StatusNorma,
} from './mvp';

export const SEM_TEMA = '__sem_tema__';
export const SEM_TEMA_LABEL = 'Sem tema informado';

export const NORM_TYPE_ALIASES: Record<number, readonly string[]> = {
  1: ['LO', 'LEI', 'Lei Ordinária', 'Lei'],
  2: ['LC', 'Lei Complementar'],
  3: ['LO', 'LOM', 'Lei Orgânica'],
  4: ['ELO', 'Emenda à Lei Orgânica'],
  6: ['DE', 'DEX', 'Decreto do Executivo'],
  11: ['DM', 'DEC', 'Decreto Municipal'],
  12: ['RES', 'Resolução'],
  13: ['DL', 'DEC', 'Decreto Legislativo'],
  14: ['RI', 'REG', 'Regimento Interno'],
};

export const PROJECT_TYPE_ALIASES: Record<number, readonly string[]> = {
  1: ['PLO', 'PL', 'Projeto de Lei Ordinária', 'Projeto de Lei'],
  2: ['PR', 'Projeto de Resolução'],
  5: ['PLC', 'PL', 'Projeto de Lei Complementar'],
  6: ['PDL', 'Projeto de Decreto Legislativo'],
  13: ['PELO', 'Projeto de Emenda à Lei Orgânica'],
  14: ['APL', 'Ante-Projeto de Lei'],
  16: ['PLT', 'Projeto de Lei de Terras'],
  22: ['PDLF', 'Projeto de Decreto Legislativo Financeiro'],
};

/**
 * Short document abbreviations must match a whole canonical token so a query
 * such as "PLO" or "LO" does not match words like "exemplo" or "pelo".
 * Common Portuguese connectors are intentionally left out of this list.
 */
const WHOLE_TOKEN_ABBREVIATIONS = new Set([
  'lo',
  'lc',
  'lom',
  'elo',
  'dex',
  'dm',
  'dec',
  'dl',
  'res',
  'reg',
  'ri',
  'plo',
  'pl',
  'pr',
  'plc',
  'pdl',
  'pelo',
  'apl',
  'plt',
  'pdlf',
]);

/**
 * Normalizes identifiers and text so searches accept accents, dots, ordinal
 * markers and formatting differences (e.g. "P.L.O.", "PLO", "nº", "23.130").
 */
export function canonicalizeLeiText(value: string | null | undefined): string {
  return (value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[.º°ª]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function tokenizeLeiQuery(query: string | null | undefined): string[] {
  const rawTokens = canonicalizeLeiText(query)
    .replace(/([a-z])(\d)/g, '$1 $2')
    .replace(/(\d)([a-z])/g, '$1 $2')
    .split(' ')
    .filter(Boolean);
  const tokens: string[] = [];
  let index = 0;
  while (index < rawTokens.length) {
    const token = rawTokens[index] as string;
    if (/^[a-z]$/.test(token)) {
      let end = index;
      while (
        end < rawTokens.length &&
        /^[a-z]$/.test(rawTokens[end] as string)
      ) {
        end += 1;
      }
      if (end - index >= 2) {
        tokens.push(rawTokens.slice(index, end).join(''));
        index = end;
        continue;
      }
    }
    tokens.push(token);
    index += 1;
  }
  return tokens;
}

export function matchesLeiTokens(
  haystack: string,
  tokens: readonly string[],
): boolean {
  if (tokens.length === 0) return true;
  // Text tokens match anywhere (accents/punctuation already normalized), while
  // numeric tokens, single letters and document abbreviations must match a
  // whole canonical token so "3" does not match "23", "1615" does not match
  // "21615" and "PLO" does not match "exemplo".
  const padded = ` ${haystack} `;
  return tokens.every((token) => {
    const wholeToken =
      /^\d+$/.test(token) ||
      /^[a-z]$/.test(token) ||
      WHOLE_TOKEN_ABBREVIATIONS.has(token);
    return wholeToken
      ? padded.includes(` ${token} `)
      : haystack.includes(token);
  });
}

export function formatNumero(value: string | number | null | undefined): string {
  const raw = String(value ?? '').trim();
  if (!raw) return '';
  if (/^\d{5,}$/.test(raw)) {
    return new Intl.NumberFormat('pt-BR').format(Number(raw));
  }
  return raw;
}

export function formatDocumentoTitle(
  tipo: string,
  numero: string | number,
  ano: number,
): string {
  const formattedNumber = formatNumero(numero);
  return ano > 0
    ? `${tipo} nº ${formattedNumber}/${ano}`
    : `${tipo} nº ${formattedNumber}`;
}

export function formatNormaTitulo(
  norma: Pick<NormaMunicipal, 'tipo' | 'numero' | 'ano'>,
): string {
  return formatDocumentoTitle(norma.tipo, norma.numero, norma.ano);
}

export function formatProjetoTitle(
  projeto: Pick<ProjetoApresentado, 'tipo' | 'numero' | 'ano'>,
): string {
  return formatDocumentoTitle(projeto.tipo, projeto.numero, projeto.ano);
}

export function statusNormaLabel(status: StatusNorma): string {
  if (status === 'revogada') return 'Revogada';
  if (status === 'alterada') return 'Alterada';
  return 'Vigente';
}

export function situacaoProjetoLabel(situacao: SituacaoProjeto): string {
  if (situacao === 'transformado') return 'Transformado em norma';
  if (situacao === 'tramitando') return 'Em tramitação';
  return 'Fora de tramitação';
}

export function situacaoProjetoDescription(situacao: SituacaoProjeto): string {
  if (situacao === 'transformado') return 'Norma vinculada localizada no SAPL.';
  if (situacao === 'tramitando') return 'Marcado como em tramitação no SAPL.';
  return 'Sem norma vinculada no SAPL.';
}

export function buildNormaHaystack(norma: NormaMunicipal): string {
  const aliases = NORM_TYPE_ALIASES[norma.tipoId] ?? [];
  const numeroRaw = String(norma.numero ?? '');
  const numeroFmt = formatNumero(numeroRaw);
  const numeroDigits = numeroRaw.replace(/\D/g, '');
  const titulo = formatNormaTitulo(norma);
  const status = statusNormaLabel(norma.status);
  const statusAliases =
    norma.status === 'vigente'
      ? 'vigente em vigor'
      : norma.status === 'alterada'
        ? 'alterada alterado'
        : 'revogada revogado';
  const revogadaPor = (norma.revogadaPor ?? [])
    .map((item) => `${item.titulo} ${item.data}`)
    .join(' ');
  const temas = norma.temas.length > 0 ? norma.temas.join(' ') : SEM_TEMA_LABEL;

  return canonicalizeLeiText(
    [
      'norma lei',
      norma.tipoId,
      norma.tipo,
      aliases.join(' '),
      titulo,
      norma.numero,
      numeroRaw,
      numeroFmt,
      numeroDigits,
      `${numeroRaw}/${norma.ano}`,
      `${numeroFmt}/${norma.ano}`,
      `${numeroDigits}/${norma.ano}`,
      norma.ano,
      norma.data,
      norma.ementa,
      temas,
      SEM_TEMA,
      status,
      statusAliases,
      revogadaPor,
    ].join(' '),
  );
}

export function buildProjetoHaystack(projeto: ProjetoApresentado): string {
  const aliases = PROJECT_TYPE_ALIASES[projeto.tipoId] ?? [];
  const titulo = formatProjetoTitle(projeto);
  const numeroFmt = formatNumero(projeto.numero);
  const numeroDigits = String(projeto.numero ?? '').replace(/\D/g, '');
  const situacao = situacaoProjetoLabel(projeto.situacao);
  const situacaoAliases =
    projeto.situacao === 'transformado'
      ? 'transformado em norma norma sancionada lei'
      : projeto.situacao === 'tramitando'
        ? 'em tramitacao tramitando'
        : 'fora de tramitacao encerrado sem norma vinculada';
  const temas = projeto.temas.length > 0 ? projeto.temas.join(' ') : SEM_TEMA_LABEL;
  const linkedNorm = projeto.norma
    ? `${projeto.norma.titulo} ${(NORM_TYPE_ALIASES[projeto.norma.tipoId] ?? []).join(' ')} ${projeto.norma.data} ${statusNormaLabel(projeto.norma.status)}`
    : '';

  return canonicalizeLeiText(
    [
      'projeto materia legislativa',
      projeto.tipoId,
      projeto.tipo,
      aliases.join(' '),
      titulo,
      projeto.numero,
      numeroFmt,
      numeroDigits,
      `${projeto.numero}/${projeto.ano}`,
      `${numeroFmt}/${projeto.ano}`,
      `${numeroDigits}/${projeto.ano}`,
      projeto.ano,
      projeto.data,
      projeto.ementa,
      projeto.observacao,
      temas,
      SEM_TEMA,
      situacao,
      situacaoAliases,
      projeto.emTramitacao ? 'em tramitacao' : '',
      linkedNorm,
    ].join(' '),
  );
}
