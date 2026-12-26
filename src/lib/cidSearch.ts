import type { CidEntry, Sexo } from '../types/sim';

export function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9.\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Curated PT-BR clinical synonyms & acronyms sourced from Apêndice C
 * of the MS/SVSA 2024 Course Workbook ("Codificação da Causa Básica do Óbito — CID-10").
 */
export const CLINICAL_SYNONYMS: Record<string, string[]> = {
  // Cardiovascular
  'acidente vascular cerebral': ['acidente vascular cerebral', 'i64', 'i63', 'i61'],
  'acidente vascular cerebral isquemico': ['infarto cerebral', 'i63'],
  'acidente vascular cerebral hemorragico': ['hemorragia intracerebral', 'i61'],
  'avc isquemico': ['infarto cerebral', 'i63'],
  'ave isquemico': ['infarto cerebral', 'i63'],
  'avc hemorragico': ['hemorragia intracerebral', 'i61'],
  'ave hemorragico': ['hemorragia intracerebral', 'i61'],
  'infarto cerebral': ['infarto cerebral', 'i63'],
  aaa: ['aneurisma da aorta abdominal', 'i71.3', 'i71.4'],
  ait: ['ataque isquemico transitorio', 'g45'],
  avc: ['acidente vascular cerebral', 'i64', 'i63', 'i61'],
  ave: ['acidente vascular cerebral', 'i64', 'i63', 'i61'],
  avch: ['hemorragia intracerebral', 'i61'],
  avci: ['infarto cerebral', 'i63'],
  bavt: ['bloqueio atrioventricular completo', 'i44.2'],
  dac: ['doenca isquemica do coracao', 'i25'],
  derrame: ['acidente vascular cerebral', 'hemorragia intracerebral', 'i61', 'i64'],
  dic: ['doenca isquemica do coracao', 'i25'],
  fa: ['fibrilacao atrial', 'i48'],
  has: ['hipertensao', 'i10', 'i11', 'i12', 'i13'],
  hipertensao: ['hipertensao', 'i10', 'i11'],
  iam: ['infarto agudo miocardio', 'i21'],
  infarto: ['infarto agudo miocardio', 'i21'],
  ic: ['insuficiencia cardiaca', 'i50'],
  icc: ['insuficiencia cardiaca', 'i50'],
  ico: ['insuficiencia coronariana', 'i24', 'i25'],
  pcr: ['parada cardiaca', 'i46'],
  parada: ['parada cardiaca', 'i46'],
  tep: ['embolia pulmonar', 'i26'],
  tvp: ['trombose venosa profunda', 'flebite e tromboflebite', 'i80', 'i82'],
  mav: ['malformacao arteriovenosa', 'q28', 'q27'],

  // Respiratório
  asma: ['asma', 'j45', 'j46'],
  bcp: ['broncopneumonia', 'j18.0'],
  dpoc: ['doenca pulmonar obstrutiva cronica', 'j44'],
  eap: ['edema pulmonar', 'j81'],
  'edema agudo': ['edema pulmonar', 'j81'],
  'edema agudo de pulmao': ['edema pulmonar', 'j81'],
  enfisema: ['enfisema', 'j43', 'j44'],
  pac: ['pneumonia', 'j18', 'j15'],
  pav: ['pneumonia', 'j18', 'j15'],
  pneumonia: ['pneumonia', 'j18', 'j15'],
  sara: ['desconforto respiratorio', 'j80'],
  srag: ['sindrome respiratoria aguda', 'j80', 'j18', 'u07'],

  // Infeccioso / Epidemiologia Brasil
  aids: ['imunodeficiencia humana', 'b20', 'b24'],
  bk: ['tuberculose', 'a15', 'a16'],
  covid: ['covid', 'u07.1', 'u07.2'],
  dda: ['diarreia e gastroenterite', 'a09'],
  dengue: ['a97.2', 'a97.1', 'a97.0', 'a97.9', 'dengue'],
  geca: ['gastroenterite', 'a09'],
  hiv: ['virus da imunodeficiencia humana', 'b20', 'b21', 'b22', 'b24'],
  mh: ['hanseniase', 'a30'],
  sepse: ['sepse', 'septicemia', 'a41', 'a40'],
  sepsis: ['sepse', 'septicemia', 'a41', 'a40'],
  'choque septico': ['sepse', 'a41.9', 'r57.2'],
  sirs: ['sepse', 'a41', 'r65'],
  tb: ['tuberculose', 'a15', 'a16'],
  tbc: ['tuberculose', 'a15', 'a16'],
  tuberculose: ['tuberculose', 'a15', 'a16'],
  zika: ['zika', 'a92.5'],

  // Metabólico / Renal / Hematológico / Autoimune
  civd: ['coagulacao intravascular disseminada', 'd65'],
  dm: ['diabetes mellitus', 'e10', 'e11', 'e14'],
  dm1: ['diabetes mellitus insulino', 'e10'],
  dmid: ['diabetes mellitus insulino', 'e10'],
  dm2: ['diabetes mellitus nao insulino', 'e11'],
  dmnid: ['diabetes mellitus nao insulino', 'e11'],
  diabetes: ['diabetes mellitus', 'e11', 'e14'],
  'diabetes tipo 1': ['diabetes mellitus insulino', 'e10'],
  'diabetes tipo 2': ['diabetes mellitus nao insulino', 'e11'],
  'diabetes mellitus tipo 1': ['diabetes mellitus insulino', 'e10'],
  'diabetes mellitus tipo 2': ['diabetes mellitus nao insulino', 'e11'],
  'dm tipo 1': ['diabetes mellitus insulino', 'e10'],
  'dm tipo 2': ['diabetes mellitus nao insulino', 'e11'],
  drc: ['doenca renal cronica', 'insuficiencia renal cronica', 'n18'],
  gnda: ['sindrome nefritica aguda', 'n00'],
  ira: ['insuficiencia renal aguda', 'n17'],
  irc: ['insuficiencia renal cronica', 'doenca renal cronica', 'n18'],
  itu: ['infeccao trato urinario', 'n39.0'],
  les: ['lupus eritematoso sistemico', 'm32'],
  nta: ['necrose tubular aguda', 'n17.0'],
  pti: ['purpura trombocitopenica idiopatica', 'd69.3'],

  // Digestivo
  cirrose: ['cirrose', 'fibrose e cirrose do figado', 'k74', 'k70.3'],
  hda: ['hemorragia gastrointestinal', 'k92.2', 'k25', 'i85.0'],
  'hemorragia digestiva': ['hemorragia gastrointestinal', 'hematemese', 'melena', 'k92.2'],
  rcu: ['colite ulcerativa', 'k51'],
  ugd: ['ulcera gastrica', 'ulcera duodenal', 'k25', 'k26', 'k27'],

  // Materno-infantil / Perinatal
  dheg: ['hipertensao', 'pre-eclampsia', 'eclampsia', 'o14', 'o15'],
  dmh: ['desconforto respiratorio do recem-nascido', 'p22.0'],
  dpp: ['descolamento prematuro da placenta', 'o45'],
  eclampsia: ['eclampsia', 'o15'],
  hellp: ['sindrome hellp', 'o14.2'],
  ofiu: ['morte fetal', 'p95'],
  rciu: ['crescimento fetal lento', 'p05'],
  salam: ['aspiracao neonatal de meconio', 'p24.0'],
  sfa: ['sofrimento fetal', 'p20'],
  shg: ['hipertensao gestacional', 'o13', 'o14', 'o15'],

  // Neurológico / Oncológico
  alzheimer: ['alzheimer', 'g30'],
  ca: ['neoplasia maligna'],
  cancer: ['neoplasia maligna', 'c80.9'],
  ela: ['doenca do neuronio motor', 'g12.2'],
  hic: ['hipertensao intracraniana', 'g93.2'],
  leucemia: ['leucemia', 'c91', 'c92', 'c95'],
  linfoma: ['linfoma', 'c81', 'c82', 'c83', 'c85'],
  lla: ['leucemia linfoblastica aguda', 'c91.0'],
  lma: ['leucemia mieloide aguda', 'c92.0'],
  neo: ['neoplasia maligna', 'c'],
  parkinson: ['parkinson', 'g20'],

  // Causas Externas
  acidente: ['acidente', 'v01', 'v89', 'w19'],
  afogamento: ['afogamento', 'w65', 'w69', 'w74', 'x71'],
  atropelamento: ['pedestre', 'v01', 'v02', 'v03', 'v04', 'v09'],
  enforcamento: ['enforcamento', 'x70', 'w75', 'y20'],
  fab: ['objeto cortante', 'x78', 'x99', 'w26'],
  faf: ['arma de fogo', 'w32', 'w33', 'w34', 'x72', 'x73', 'x74', 'x93', 'x94', 'x95'],
  homicidio: ['agressao', 'x85', 'x95', 'y09'],
  paf: ['arma de fogo', 'w32', 'w33', 'w34', 'x72', 'x73', 'x74', 'x93', 'x94', 'x95'],
  suicidio: ['autoprovocada', 'x60', 'x70', 'x84'],
  tce: ['traumatismo intracraniano', 's06'],
  trm: ['traumatismo da medula espinal', 's14', 's24', 's34'],
};

const STOPWORDS = new Set(['de', 'do', 'da', 'dos', 'das']);

/** Splits into words without "de/do/da", unless that is all there is (still typing). */
function toWords(normalized: string): string[] {
  const words = normalized.split(' ').filter(Boolean);
  const meaningful = words.filter((w) => !STOPWORDS.has(w));
  return meaningful.length > 0 ? meaningful : words;
}

/** So "pulmão" finds "pulmões", "rim" finds "rins" and "renal" finds "renais". */
function singular(word: string): string {
  if (word.length < 4) return word;
  return word.replace(/(oes|aes)$/, 'ao').replace(/ais$/, 'al').replace(/ns$/, 'm');
}

/** A piece of the query: a literal word, or a clinical term/acronym with its targets. */
interface Concept {
  term: string;
  codes: string[];
  phrases: string[];
  isSynonym: boolean;
}

const SYNONYM_CONCEPTS = Object.entries(CLINICAL_SYNONYMS)
  .map(([key, targets]) => {
    const codes: string[] = [];
    const phrases: string[] = [];
    for (const target of targets) {
      if (/^[a-z]\d{0,2}(\.\d)?$/.test(target)) codes.push(target.replace(/\./g, ''));
      else phrases.push(toWords(normalizeText(target)).join(' '));
    }
    const words = toWords(normalizeText(key));
    return { words, concept: { term: words.join(' '), codes, phrases, isSynonym: true } };
  })
  .sort((a, b) => b.words.length - a.words.length);

/** Longest synonym key wins, so "infarto cerebral" is not read as "infarto" (IAM). */
function parseConcepts(words: string[]): Concept[] {
  const concepts: Concept[] = [];
  for (let i = 0; i < words.length; ) {
    const match = SYNONYM_CONCEPTS.find((s) => s.words.every((w, j) => words[i + j] === w));
    if (match) {
      concepts.push(match.concept);
      i += match.words.length;
    } else {
      concepts.push({ term: words[i], codes: [], phrases: [], isSynonym: false });
      i += 1;
    }
  }
  return concepts;
}

export interface IndexedCidEntry {
  entry: CidEntry;
  codeNorm: string;
  codeCompact: string;
  /** Description without stopwords, as written and in the singular. */
  desc: string;
  descSingular: string;
  /** Both forms, space-padded for word-boundary matching. */
  haystack: string;
}

export function buildCidIndex(entries: CidEntry[]): IndexedCidEntry[] {
  return entries.map((entry) => {
    const codeNorm = normalizeText(entry.c);
    const words = toWords(normalizeText(entry.d).replace(/\./g, ' '));
    const desc = words.join(' ');
    const descSingular = words.map(singular).join(' ');
    return {
      entry,
      codeNorm,
      codeCompact: codeNorm.replace(/\./g, ''),
      desc,
      descSingular,
      haystack: ` ${desc} | ${descSingular} `,
    };
  });
}

function hasLiteral(item: IndexedCidEntry, { term, isSynonym }: Concept): boolean {
  return [term, singular(term)].some((t) => {
    // Acronyms must be whole words ("ca" is not "causa"), as must single letters ("hepatite b").
    if (isSynonym || t.length === 1) return item.haystack.includes(` ${t} `);
    if (t.length <= 3) return item.haystack.includes(` ${t}`);
    return item.haystack.includes(t);
  });
}

function scoreSynonym(item: IndexedCidEntry, concept: Concept): number {
  let score = 0;
  const prefix = concept.codes.find((code) => item.codeCompact.startsWith(code));
  if (prefix) score += item.codeCompact === prefix ? 540 : 430;
  if (concept.phrases.some((phrase) => item.haystack.includes(phrase))) score += 360;
  return score;
}

export interface CidSearchOptions {
  limit?: number;
  sexo?: Sexo;
}

export function searchCid10(
  entries: CidEntry[] | IndexedCidEntry[],
  query: string,
  options: CidSearchOptions = {},
): CidEntry[] {
  const limit = options.limit ?? 15;
  const qNorm = normalizeText(query);
  if (!qNorm) return [];

  const qCompact = qNorm.replace(/\./g, '');
  const words = toWords(qNorm);
  const q = words.join(' ');
  const qSingular = words.map(singular).join(' ');
  const concepts = parseConcepts(words);
  const synonymCount = concepts.filter((c) => c.isSynonym).length;
  const looksLikeCode = /^[a-z]\d{1,3}(\.?\d)?$/.test(qNorm);

  const indexed: IndexedCidEntry[] =
    entries.length > 0 && 'entry' in entries[0]
      ? (entries as IndexedCidEntry[])
      : buildCidIndex(entries as CidEntry[]);

  const scored: Array<{ item: IndexedCidEntry; score: number; synonyms: number; literals: number }> = [];

  for (const item of indexed) {
    let score = 0;
    let synonyms = 0;
    let literals = 0;

    if (item.codeNorm === qNorm || item.codeCompact === qCompact) {
      score += 1000;
    } else if (item.codeCompact.startsWith(qCompact) && looksLikeCode) {
      score += 700 - (item.codeCompact.length - qCompact.length) * 15;
    }

    for (const concept of concepts) {
      if (concept.isSynonym) {
        const synonymScore = scoreSynonym(item, concept);
        score += synonymScore;
        if (synonymScore > 0 || hasLiteral(item, concept)) synonyms += 1;
      } else if (
        hasLiteral(item, concept) ||
        (/[a-z]\d/.test(concept.term) && item.codeCompact.includes(concept.term.replace(/\./g, '')))
      ) {
        literals += 1;
      }
    }

    const allPresent = synonyms + literals === concepts.length;
    if (item.desc === q || item.descSingular === qSingular) {
      score += 600;
    } else if (item.desc.startsWith(q) || item.descSingular.startsWith(qSingular)) {
      score += 300 + (concepts.length - 1) * 75;
    } else if (allPresent) {
      score += 180 + concepts.length * 25;
      if (concepts.length > 1 && (item.desc.includes(q) || item.descSingular.includes(qSingular))) {
        score += 100;
      }
    }

    // With no clinical term to anchor on, every typed word has to match.
    const relevant = synonymCount > 0 ? synonyms > 0 : allPresent;
    if (score === 0 || (!relevant && !looksLikeCode)) continue;

    // Favor non-deprecated codes and codes valid as underlying cause
    if (item.entry.dep === undefined) {
      score += 20;
    } else {
      score -= 80;
    }
    if (item.entry.o !== 'N') {
      score += 8;
    }

    // Demote sex-incompatible codes when patient sex is already known
    if (
      (options.sexo === 'M' || options.sexo === 'F') &&
      item.entry.s !== '' &&
      item.entry.s !== options.sexo
    ) {
      score -= 120;
    }

    scored.push({ item, score, synonyms, literals });
  }

  // On ties, text searches put the generic "não especificado" entries first, shortest first.
  const tieRank = (item: IndexedCidEntry) =>
    !looksLikeCode && item.desc.includes('nao especificad') ? item.desc.length : Number.MAX_SAFE_INTEGER;
  scored.sort(
    (a, b) =>
      b.synonyms - a.synonyms ||
      b.literals - a.literals ||
      b.score - a.score ||
      tieRank(a.item) - tieRank(b.item) ||
      a.item.entry.c.localeCompare(b.item.entry.c),
  );

  return scored.slice(0, limit).map((s) => s.item.entry);
}
