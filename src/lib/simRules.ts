import type {
  AdaptiveBlocks,
  CidEntry,
  DoFormState,
  PartILineKey,
  UnderlyingCauseInfo,
  ValidationIssue,
  ValidationSummary,
} from '../types/sim';
import { normalizeText } from './cidSearch';
import { toLocalIsoDate } from './date';
import { parseDurationDays } from './duration';

export interface GarbageCodeInfo {
  label: string;
  explanation: string;
  suggestion: string;
}

/**
 * Curated list of garbage / ill-defined codes based on MS/SVSA & GBD guidelines.
 * Keys match exact code (e.g., "R99") or 3-character prefix (e.g., "I46").
 */
export const GARBAGE_CODES: Record<string, GarbageCodeInfo> = {
  I64: {
    label: 'AVC não especificado',
    explanation: 'Não informa se o acidente vascular cerebral foi isquêmico ou hemorrágico (Apêndice A, Curso MS/SVSA 2024).',
    suggestion: 'Especifique o tipo (ex.: I63 infarto cerebral, I61 hemorragia intracerebral) e a causa.',
  },
  I46: {
    label: 'Modo de morrer (Parada cardíaca)',
    explanation: 'Parada cardiorrespiratória descreve o mecanismo final do óbito, não a doença que o iniciou.',
    suggestion: 'Informe na linha abaixo a causa clínica que levou à parada (ex.: IAM, sepse, embolia pulmonar).',
  },
  'R09.2': {
    label: 'Modo de morrer (Parada respiratória)',
    explanation: 'Parada respiratória é um evento terminal comum a diversas patologias.',
    suggestion: 'Especifique a doença de base responsável (ex.: pneumonia, DPOC exacerbada, AVC).',
  },
  J96: {
    label: 'Mecanismo intermediário (Insuficiência respiratória)',
    explanation: 'Insuficiência respiratória é uma consequência fisiopatológica, não causa básica adequada.',
    suggestion: 'Mantenha na linha superior (a) e indique a etiologia abaixo (ex.: pneumonia bacteriana, COVID-19).',
  },
  R57: {
    label: 'Mecanismo intermediário (Choque)',
    explanation: 'Choque não especificado (hipovolêmico, cardiogênico, séptico) precisa da causa subjacente.',
    suggestion: 'Informe o foco ou evento inicial (ex.: hemorragia digestiva alta, IAM, infecção urinária).',
  },
  R99: {
    label: 'Causa mal definida / desconhecida',
    explanation: 'O código R99 indica causa desconhecida e reduz a utilidade epidemiológica da DO.',
    suggestion: 'Se houver hipótese clínica ou prontuário, detalhe-a. Caso contrário, encaminhe para SVO/IML conforme fluxo local.',
  },
  R98: {
    label: 'Morte sem assistência',
    explanation: 'Indica óbito sem assistência médica, sem informar doença básica.',
    suggestion: 'Verifique prontuários e relato familiar; se sem esclarecimento, siga protocolo de verificação de óbito.',
  },
  R96: {
    label: 'Morte súbita sem causa especificada',
    explanation: 'Descreve apenas a evolução temporal súbita, sem definir etiologia.',
    suggestion: 'Informe cardiopatia ou causa suspeita investigada, ou encaminhe ao SVO se necessário.',
  },
  I50: {
    label: 'Causa intermediária (Insuficiência cardíaca)',
    explanation: 'Insuficiência cardíaca costuma ser consequência de doença hipertensiva, isquêmica ou valvar.',
    suggestion: 'Se conhecida, informe a causa de origem abaixo (ex.: doença cardíaca hipertensiva, miocardiopatia isquêmica).',
  },
  'A41.9': {
    label: 'Sepse não especificada',
    explanation: 'A sepse/septicemia sem foco ou agente infeccioso reduz a qualidade da vigilância.',
    suggestion: 'Se identificado, informe o foco primário na linha abaixo (ex.: pneumonia, ITU, infecção abdominal).',
  },
  'N17.9': {
    label: 'Insuficiência renal aguda não especificada',
    explanation: 'Frequentamente representa complicação secundária a choque, sepse ou desidratação.',
    suggestion: 'Informe a condição que desencadeou a lesão renal na linha abaixo.',
  },
  N19: {
    label: 'Insuficiência renal não especificada',
    explanation: 'Não distingue quadro agudo/crônico nem a doença primária (DM, HAS, glomerulopatia).',
    suggestion: 'Especifique a etiologia de base (ex.: doença renal crônica por diabetes mellitus tipo 2).',
  },
  I10: {
    label: 'Hipertensão essencial isolada',
    explanation: 'Hipertensão arterial essencial isolada raramente deve permanecer como causa básica sem doença de órgão-alvo.',
    suggestion: 'Se houver repercussão cardíaca ou renal, utilize I11–I13 ou informe o evento principal (AVC/IAM).',
  },
  C80: {
    label: 'Neoplasia maligna de sítio não especificado',
    explanation: 'Sítio primário não especificado impede ações direcionadas de rastreamento e controle do câncer.',
    suggestion: 'Informe o órgão/sítio primário da neoplasia sempre que conhecido.',
  },
  Y34: {
    label: 'Causa externa de intenção indeterminada',
    explanation: 'Não esclarece se o evento foi acidental, autoprovocado ou agressão.',
    suggestion: 'No Bloco VII, registre a melhor evidência disponível (ou mantenha para investigação do IML/vigilância).',
  },
  X59: {
    label: 'Exposição a fator não especificado',
    explanation: 'Não descreve o mecanismo do acidente ou trauma.',
    suggestion: 'Detalhe o tipo de evento externo (ex.: queda, colisão de trânsito, queimadura).',
  },
};

const ILL_DEFINED_EXACT = new Set(['I46.9', 'I95.9', 'I99', 'J96.0', 'J96.9', 'P28.5']);

/**
 * Ill-defined conditions of Modification Rule A (Curso MS/SVSA 2024, livro-texto p. 75):
 * the list above plus R00–R94 and R96–R99. R95 (sudden infant death) is left out on purpose.
 */
export function isIllDefinedCid(cid: string): boolean {
  const code = cid.trim().toUpperCase();
  return ILL_DEFINED_EXACT.has(code) || (/^R\d\d/.test(code) && !code.startsWith('R95'));
}

const ILL_DEFINED_INFO: GarbageCodeInfo = {
  label: 'Causa mal definida',
  explanation: 'Sintomas e afecções mal definidas não explicam o que levou ao óbito (Regra de Modificação A).',
  suggestion: 'Se houver outra doença conhecida, informe-a como causa básica, na linha abaixo.',
};

/**
 * Chapter XIX (S00–T98) describes the injury and cannot be the underlying cause, which is
 * the external cause (V01–Y98) — Protocolos de codificações especiais em mortalidade (MS).
 */
export function isInjuryCid(cid: string): boolean {
  return /^[ST]\d\d/.test(cid.trim().toUpperCase());
}

export function findGarbageCode(cid: string): GarbageCodeInfo | null {
  const code = cid.trim().toUpperCase();
  if (!code) return null;
  if (GARBAGE_CODES[code]) return GARBAGE_CODES[code];
  const prefix = code.slice(0, 3);
  if (GARBAGE_CODES[prefix]) return GARBAGE_CODES[prefix];
  return isIllDefinedCid(code) ? ILL_DEFINED_INFO : null;
}

/**
 * Incomplete clinical terms requiring clarification (Apêndice A, Livro-Texto MS/SVSA 2024, pp. 91–95).
 */
export interface IncompleteTermHint {
  id: string;
  term: string;
  needed: string;
  pattern: RegExp;
  satisfiedBy?: RegExp;
}

export const INCOMPLETE_TERMS: IncompleteTermHint[] = [
  {
    id: 'avc',
    term: 'AVC / AVE',
    needed: 'Especifique o tipo (hemorrágico, isquêmico, trombótico ou embólico) e a causa.',
    pattern: /\b(avc|ave|acidente vascular cerebral|acidente vascular encefalico)\b/,
    satisfiedBy: /(hemorrag|isquem|trombot|embol|subaracnoid|intracerebr)/,
  },
  {
    id: 'anemia',
    term: 'Anemia',
    needed: 'Informe se é primária (qual tipo) ou secundária (qual a causa básica).',
    pattern: /\banemia\b/,
    satisfiedBy: /(ferropriv|megaloblast|aplastic|hemolitic|falciform|deficiencia|secundaria|pos-hemorrag)/,
  },
  {
    id: 'cirrose',
    term: 'Cirrose hepática',
    needed: 'Especifique a causa (ex.: alcoólica, viral B/C, biliar, autoimune).',
    pattern: /\bcirrose\b/,
    satisfiedBy: /(alcool|viral|hepatite|biliar|autoimun|criptogenic|esteato|medicament)/,
  },
  {
    id: 'diabetes',
    term: 'Diabetes mellitus',
    needed: 'Informe o tipo (1, 2 ou gestacional) e se houve complicações associadas.',
    pattern: /\b(diabetes|dm)\b/,
    satisfiedBy: /(tipo 1|tipo 2|insulino|nao insulino|gestacional|cetoacid|coma|renal|nefro|complic)/,
  },
  {
    id: 'neoplasia',
    term: 'Câncer / Neoplasia / Tumor',
    needed: 'Informe a localização primária (órgão) e comportamento (maligno ou benigno).',
    pattern: /\b(cancer|carcinoma|neoplasia|tumor)\b/,
    satisfiedBy: /(pulm|mama|prostat|colon|ret[ao]|estomag|figad|pancre|cervic|uter|ovari|pele|encefal|cerebr|renal|rim|bexig|tireoid|esofag|laring|leucemia|linfoma|mieloma)/,
  },
  {
    id: 'fratura',
    term: 'Fratura',
    needed: 'Informe a localização e se é traumática (com circunstância no Bloco VII) ou patológica.',
    pattern: /\bfratura\b/,
    satisfiedBy: /(patolog|traumat|femur|quadril|cranio|coluna|bacia|vertebra|osteopor)/,
  },
  {
    id: 'ulcera-peptica',
    term: 'Úlcera péptica',
    needed: 'Informe se houve hemorragia ou perfuração.',
    pattern: /\bulcera (peptica|gastrica|duodenal|gastroduodenal)\b/,
    satisfiedBy: /(hemorrag|perfur)/,
  },
  {
    id: 'hemorragia',
    term: 'Hemorragia',
    needed: 'Especifique a localização e a causa da hemorragia.',
    pattern: /\bhemorragia\b/,
    satisfiedBy: /(cerebr|intracerebr|subaracnoid|gastrointest|digestiv|variz|ulcera|pos-parto|anteparto|pulmonar|intra-abdominal|subdural)/,
  },
  {
    id: 'insuf-hepatica',
    term: 'Insuficiência hepática',
    needed: 'Informe a causa de base (ex.: hepatite viral, cirrose alcoólica, intoxicação).',
    pattern: /\binsuficiencia (hepatica|do figado)\b/,
    satisfiedBy: /(alcool|viral|hepatite|cirrose|medicament|toxica|fulminante por)/,
  },
];

export function findIncompleteTerms(text: string): IncompleteTermHint[] {
  const norm = normalizeText(text);
  if (!norm) return [];
  return INCOMPLETE_TERMS.filter(
    (hint) => hint.pattern.test(norm) && !(hint.satisfiedBy && hint.satisfiedBy.test(norm)),
  );
}

/**
 * Official Brazilian presumptive maternal death codes (Anexo 1,
 * Protocolos de Codificações Especiais em Mortalidade — MS, p. 55).
 */
const PRESUMPTIVE_MATERNAL_EXACT = new Set([
  'A54.2', 'D65', 'G93.2', 'I10', 'I26.9', 'I42.9', 'I46.9', 'I50.0', 'I50.9',
  'I64', 'J13', 'J14', 'J81', 'K72.0', 'R56.8', 'R57.1', 'R57.8', 'R58',
  'R98', 'R99', 'Y57.9',
]);

const PRESUMPTIVE_MATERNAL_PREFIXES = [
  'A40', 'A41', 'G40', 'I21', 'I74', 'J10', 'J11', 'J12', 'J15', 'J16', 'J18',
  'K65', 'N17', 'N71', 'Y48',
];

export function isPresumptiveMaternalCid(cid: string): boolean {
  const code = cid.trim().toUpperCase();
  if (!code) return false;
  if (PRESUMPTIVE_MATERNAL_EXACT.has(code)) return true;
  if (code.startsWith('N73.') && ['3', '4', '5', '6', '7', '8', '9'].includes(code.charAt(4))) {
    return true;
  }
  return PRESUMPTIVE_MATERNAL_PREFIXES.includes(code.slice(0, 3));
}

/**
 * Completed units accepted for each unit (Manual da DO, MS 2022, campo 9): under 1 hour in
 * minutes, under 1 day in hours, under 30 days in days, under 1 year in months, else years.
 * The manual sets no maximum age; 130 years only catches typos.
 */
export const AGE_LIMITS: Record<DoFormState['idadeUnidade'], { min: number; max: number }> = {
  minutos: { min: 0, max: 59 },
  horas: { min: 1, max: 23 },
  dias: { min: 1, max: 29 },
  meses: { min: 1, max: 11 },
  anos: { min: 1, max: 130 },
};

export function isAgeOutOfRange(valor: string, unidade: DoFormState['idadeUnidade']): boolean {
  if (!valor.trim()) return false;
  const num = Number(valor);
  const { min, max } = AGE_LIMITS[unidade];
  return !Number.isFinite(num) || Math.floor(num) < min || Math.floor(num) > max;
}

export function getAgeInYears(valor: string, unidade: DoFormState['idadeUnidade']): number | null {
  if (!valor.trim()) return null;
  const num = Number(valor);
  if (!Number.isFinite(num) || num < 0) return null;
  switch (unidade) {
    case 'anos':
      return num;
    case 'meses':
      return num / 12;
    case 'dias':
      return num / 365.25;
    case 'horas':
      return num / (365.25 * 24);
    case 'minutos':
      return num / (365.25 * 24 * 60);
  }
}

export function isExternalCauseCid(cid: string): boolean {
  const first = cid.trim().toUpperCase().charAt(0);
  return ['V', 'W', 'X', 'Y', 'S', 'T'].includes(first);
}

export function getAdaptiveBlocks(form: DoFormState): AdaptiveBlocks {
  const ageYears = getAgeInYears(form.idadeValor, form.idadeUnidade);
  const showFetalInfant = form.tipoObito === 'fetal' || (ageYears !== null && ageYears < 1);
  const showMif =
    form.tipoObito !== 'fetal' && form.sexo === 'F' && ageYears !== null && ageYears >= 10 && ageYears <= 49;

  const partICodes = (['a', 'b', 'c', 'd'] as PartILineKey[]).map((k) => form.parteI[k].cid);
  const partIICodes = form.parteII.map((l) => l.cid);
  const hasExternalCid = [...partICodes, ...partIICodes].some(isExternalCauseCid);

  return {
    showFetalInfant,
    showMif,
    showExternalCauses: form.circunstanciaTipo === 'nao_natural' || hasExternalCid,
  };
}

export function computeUnderlyingCause(form: DoFormState): UnderlyingCauseInfo {
  const order: PartILineKey[] = ['d', 'c', 'b', 'a'];
  for (const line of order) {
    const entry = form.parteI[line];
    if (entry.cid.trim() || entry.descricao.trim()) {
      return {
        line,
        cid: entry.cid.trim().toUpperCase(),
        descricao: entry.descricao.trim(),
      };
    }
  }
  return { line: null, cid: '', descricao: '' };
}

export function validateDoForm(
  form: DoFormState,
  cidMap: Map<string, CidEntry>,
  today: string = toLocalIsoDate(),
): ValidationSummary {
  const errors: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];
  const infos: ValidationIssue[] = [];

  const adaptive = getAdaptiveBlocks(form);
  const underlyingCause = computeUnderlyingCause(form);

  // Core required fields
  if (!form.dataObito) {
    errors.push({
      id: 'missing-data',
      severity: 'error',
      field: 'dataObito',
      title: 'Data do óbito obrigatória',
      message: 'Informe a data em que ocorreu o óbito.',
    });
  }

  if (form.dataObito > today) {
    errors.push({
      id: 'future-date',
      severity: 'error',
      field: 'dataObito',
      title: 'Data do óbito no futuro',
      message: 'A data informada é posterior a hoje. Confira o dia, o mês e o ano.',
    });
  }

  if (!form.sexo) {
    errors.push({
      id: 'missing-sexo',
      severity: 'error',
      field: 'sexo',
      title: 'Sexo obrigatório',
      message: 'Selecione o sexo do falecido (ou Ignorado quando indeterminado).',
    });
  }

  // Age is not filled in for fetal deaths (Manual da DO, campo 9).
  if (form.tipoObito !== 'fetal') {
    if (!form.idadeValor.trim()) {
      warnings.push({
        id: 'missing-age',
        severity: 'warning',
        field: 'idadeValor',
        title: 'Idade não informada',
        message:
          form.sexo === 'F'
            ? 'Sem a idade não dá para saber se o Campo 37 (mulher de 10 a 49 anos) é obrigatório.'
            : 'Informe a idade, mesmo que presumida. Deixe em branco apenas se não for possível identificá-la.',
      });
    } else if (isAgeOutOfRange(form.idadeValor, form.idadeUnidade)) {
      const { min, max } = AGE_LIMITS[form.idadeUnidade];
      errors.push({
        id: 'age-out-of-range',
        severity: 'error',
        field: 'idadeValor',
        title: 'Idade fora do intervalo da unidade',
        message: `Em ${form.idadeUnidade}, informe de ${min} a ${max}. A idade não será exportada até ser corrigida.`,
        suggestion: 'Use a unidade adequada (ex.: 36 horas = 1 dia; 30 dias = 1 mês; 18 meses = 1 ano).',
      });
    }
  }

  if (!form.municipioOcorrencia.trim()) {
    errors.push({
      id: 'missing-mun-ocor',
      severity: 'error',
      field: 'municipioOcorrencia',
      title: 'Município de ocorrência obrigatório',
      message: 'Informe a UF e o município onde ocorreu o óbito (CODMUNOCOR).',
    });
  }

  if (!form.municipioResidencia.trim()) {
    warnings.push({
      id: 'missing-mun-res',
      severity: 'warning',
      field: 'municipioResidencia',
      title: 'Município de residência não informado',
      message: 'Essencial para análises epidemiológicas e alocação de taxas municipais (CODMUNRES).',
    });
  }

  if (!form.parteI.a.cid.trim() && !form.parteI.a.descricao.trim()) {
    errors.push({
      id: 'missing-line-a',
      severity: 'error',
      field: 'parteI.a',
      title: 'Linha (a) da Parte I obrigatória',
      message: 'Informe ao menos a doença ou condição que levou diretamente à morte na linha (a).',
    });
  }

  // Detect gaps in Part I causal chain
  const order: PartILineKey[] = ['a', 'b', 'c', 'd'];
  let seenEmpty = false;
  for (const line of order) {
    const filled = Boolean(form.parteI[line].cid.trim() || form.parteI[line].descricao.trim());
    if (!filled) {
      seenEmpty = true;
    } else if (seenEmpty) {
      warnings.push({
        id: `gap-line-${line}`,
        severity: 'warning',
        field: `parteI.${line}`,
        title: `Lacuna na sequência causal (linha ${line})`,
        message: `A linha (${line}) está preenchida após uma linha anterior em branco. A cadeia da Parte I deve ser contínua de (a) até a causa básica.`,
        suggestion: 'Reorganize as linhas sem deixar espaços vazios entre elas.',
      });
    }
  }

  // A cause on a lower line must have started no later than the one above it
  // (Curso MS/SVSA 2024, "Duração da afecção"). Lines without a readable time are skipped.
  let previous: { line: PartILineKey; days: number; text: string } | null = null;
  for (const line of order) {
    const text = form.parteI[line].tempo.trim();
    const days = parseDurationDays(text);
    if (days === null) continue;
    if (previous && days < previous.days) {
      warnings.push({
        id: `time-order-${line}`,
        severity: 'warning',
        field: `parteI.${line}`,
        title: `Tempos incoerentes entre as linhas (${previous.line}) e (${line})`,
        message: `A linha (${line}), com ${text}, teria começado depois da linha (${previous.line}), com ${previous.text}. A causa não pode ser mais recente que a consequência.`,
        suggestion: 'Revise os tempos ou a ordem das causas.',
      });
    }
    previous = { line, days, text };
  }

  // Prohibit "natimorto" in Bloco V (Manual 2022, p. 42)
  const allDescriptions = [
    ...order.map((k) => ({ key: `parteI.${k}`, text: form.parteI[k].descricao })),
    ...form.parteII.map((l, idx) => ({ key: `parteII.${idx}`, text: l.descricao })),
  ];
  for (const item of allDescriptions) {
    if (/\bnatimorto\b/.test(normalizeText(item.text))) {
      errors.push({
        id: `natimorto-${item.key}`,
        severity: 'error',
        field: item.key,
        title: 'Evite "natimorto" como causa de morte',
        message: 'Segundo o Manual da DO (MS, 2022), "natimorto" não é causa de óbito; o caráter fetal já é marcado no Bloco I.',
        suggestion: 'Informe a afecção fetal/materna/placentária que ocasionou o óbito fetal.',
      });
    }
  }

  // Apêndice A incomplete terms check on the underlying cause description
  if (underlyingCause.descricao) {
    for (const hint of findIncompleteTerms(underlyingCause.descricao)) {
      warnings.push({
        id: `incomplete-${hint.id}`,
        severity: 'warning',
        field: underlyingCause.line ? `parteI.${underlyingCause.line}` : 'parteI',
        title: `Termo incompleto na causa básica: ${hint.term}`,
        message: 'Conforme o Apêndice A do Curso MS/SVSA 2024, este termo requer esclarecimento adicional.',
        suggestion: hint.needed,
      });
    }
  }

  // Validate CID-10 metadata for all populated lines
  const allLines: Array<{ key: string; cid: string; isUnderlying: boolean }> = [
    ...order.map((k) => ({
      key: `parteI.${k}`,
      cid: form.parteI[k].cid.trim().toUpperCase(),
      isUnderlying: underlyingCause.line === k,
    })),
    ...form.parteII.map((l, idx) => ({
      key: `parteII.${idx}`,
      cid: l.cid.trim().toUpperCase(),
      isUnderlying: false,
    })),
  ];

  let presumptiveMaternalCidFound: string | null = null;

  for (const item of allLines) {
    if (!item.cid) continue;

    if (adaptive.showMif && !presumptiveMaternalCidFound && isPresumptiveMaternalCid(item.cid)) {
      presumptiveMaternalCidFound = item.cid;
    }

    const entry = cidMap.get(item.cid);
    if (!entry) {
      warnings.push({
        id: `unknown-cid-${item.key}`,
        severity: 'warning',
        field: item.key,
        title: `Código CID-10 não encontrado (${item.cid})`,
        message: 'Esse código não consta na tabela oficial DATASUS/MS carregada.',
        suggestion: 'Use a busca integrada para selecionar a subcategoria oficial.',
      });
      continue;
    }

    if (entry.dep !== undefined) {
      warnings.push({
        id: `deprecated-2019-${entry.c}`,
        severity: 'warning',
        field: item.key,
        title: `Código substituído na CID-10 2019 (${entry.c})`,
        message: `A atualização MS/SVSA 2019 excluiu ou substituiu ${entry.c} (${entry.d}).`,
        suggestion: entry.dep
          ? `Prefira a subcategoria atualizada: ${entry.dep}.`
          : 'Busque o diagnóstico novamente e escolha um código vigente.',
      });
    }

    if ((form.sexo === 'M' || form.sexo === 'F') && entry.s && entry.s !== form.sexo) {
      errors.push({
        id: `sex-mismatch-${item.key}`,
        severity: 'error',
        field: item.key,
        title: `Incompatibilidade de sexo (${entry.c})`,
        message: `A subcategoria ${entry.c} (${entry.d}) é restrita ao sexo ${entry.s === 'F' ? 'feminino' : 'masculino'} no DATASUS.`,
        suggestion: 'Revise o sexo informado ou selecione um código compatível.',
      });
    }

    if (item.isUnderlying && isInjuryCid(entry.c)) {
      errors.push({
        id: `injury-underlying-${entry.c}`,
        severity: 'error',
        field: item.key,
        title: `Lesão não pode ser causa básica (${entry.c})`,
        message: `${entry.c} (${entry.d}) descreve a natureza da lesão. A causa básica é a circunstância que a provocou.`,
        suggestion:
          underlyingCause.line === 'd'
            ? 'As quatro linhas estão ocupadas: reúna lesões em uma mesma linha e informe a causa externa (V01–Y98) por último.'
            : 'Informe a causa externa (V01–Y98) na linha abaixo das lesões.',
      });
    } else if (item.isUnderlying) {
      if (entry.o === 'N') {
        warnings.push({
          id: `causaobito-n-${entry.c}`,
          severity: 'warning',
          field: item.key,
          title: `Código restrito como causa básica (${entry.c})`,
          message: `O DATASUS marca ${entry.c} (${entry.d}) como de baixa ou nenhuma probabilidade de constituir causa básica de óbito (CAUSAOBITO = N).`,
          suggestion: 'Se houver condição anterior que desencadeou este quadro, registre-a na linha abaixo.',
        });
      }

      const garbage = findGarbageCode(entry.c);
      if (garbage) {
        warnings.push({
          id: `garbage-${entry.c}`,
          severity: 'warning',
          field: item.key,
          title: `${garbage.label} (${entry.c})`,
          message: garbage.explanation,
          suggestion: garbage.suggestion,
        });
      }
    }
  }

  // Adaptive MIF rules (Campo 37 official)
  if (adaptive.showMif) {
    if (!form.campo37Mif) {
      errors.push({
        id: 'missing-mif',
        severity: 'error',
        field: 'campo37Mif',
        title: 'Campo 37 obrigatório (Mulher em Idade Fértil — 10–49 anos)',
        message: 'Para óbitos femininos entre 10 e 49 anos, informe a situação gestacional/puerperal no Campo 37.',
      });
    }
    if (
      presumptiveMaternalCidFound &&
      (!form.campo37Mif || form.campo37Mif === '8' || form.campo37Mif === '9')
    ) {
      warnings.push({
        id: `presumptive-maternal-${presumptiveMaternalCidFound}`,
        severity: 'warning',
        field: 'campo37Mif',
        title: `Presunção de óbito materno (${presumptiveMaternalCidFound})`,
        message:
          'Este CID consta no Anexo 1 dos Protocolos Especiais do MS como causa de presunção de óbito materno em MIF (Portaria MS nº 1.119/2008).',
        suggestion: 'Confirme cuidadosamente se o óbito ocorreu durante gravidez, parto, abortamento ou até 1 ano após.',
      });
    }
  }

  // Adaptive Bloco IV (Fetal / < 1 ano) + CFM 1.779/2005
  if (adaptive.showFetalInfant) {
    if (!form.pesoGramas.trim() || !form.gestacaoSemanas.trim()) {
      warnings.push({
        id: 'missing-bloco-iv',
        severity: 'warning',
        field: 'pesoGramas',
        title: 'Bloco IV incompleto (fetal / menor de 1 ano)',
        message: 'Preencha o peso ao nascer (Campo 35) e as semanas de gestação (Campo 31) para vigilância materno-infantil.',
      });
    }

    if (form.tipoObito === 'fetal' && form.numeroDnv.trim()) {
      errors.push({
        id: 'fetal-with-dnv',
        severity: 'error',
        field: 'numeroDnv',
        title: 'Campo 36 (DNV) não se aplica a óbito fetal',
        message: 'Segundo o Manual da DO (MS, 2022), o número da Declaração de Nascido Vivo só deve ser preenchido para óbitos não fetais.',
      });
    }

    const weeks = form.gestacaoSemanas.trim() ? Number(form.gestacaoSemanas) : null;
    const weight = form.pesoGramas.trim() ? Number(form.pesoGramas) : null;
    if (
      form.tipoObito === 'fetal' &&
      weeks !== null &&
      weight !== null &&
      weeks < 20 &&
      weight < 500
    ) {
      infos.push({
        id: 'cfm-fetal-threshold',
        severity: 'info',
        field: 'gestacaoSemanas',
        title: 'Critério de obrigatoriedade (Resolução CFM nº 1.779/2005)',
        message:
          'Para óbito fetal com < 20 semanas e < 500 g (e estatura < 25 cm), a emissão da DO não é obrigatória, exceto se a família desejar sepultamento.',
      });
    }
  }

  // Adaptive Bloco VII (Causas Externas)
  if (adaptive.showExternalCauses) {
    if (!form.circObito) {
      errors.push({
        id: 'missing-circ-obito',
        severity: 'error',
        field: 'circObito',
        title: 'Campo 48 obrigatório (Causas Externas)',
        message: 'Detectada causa externa (Bloco VII / CID S, T, V, W, X ou Y). Selecione acidente, suicídio, homicídio ou outros.',
      });
    }
    infos.push({
      id: 'info-iml',
      severity: 'info',
      field: 'circObito',
      title: 'Fluxo legal — Resolução CFM nº 1.779/2005',
      message: 'Óbitos violentos ou não naturais devem, obrigatoriamente, ser atestados pelo Instituto Médico-Legal (IML).',
    });
  }

  if (errors.length === 0 && warnings.length === 0 && (underlyingCause.cid || underlyingCause.descricao)) {
    infos.push({
      id: 'clean-chain',
      severity: 'info',
      field: 'parteI',
      title: 'Cadeia causal consistente',
      message: 'Nenhuma inconsistência determinística encontrada nas regras verificadas.',
    });
  }

  const rawScore = 100 - errors.length * 18 - warnings.length * 8;
  const score = Math.max(0, Math.min(100, rawScore));

  return {
    score,
    errors,
    warnings,
    infos,
    underlyingCause,
    adaptive,
  };
}
