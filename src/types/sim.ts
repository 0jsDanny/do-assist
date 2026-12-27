export type PerfilUsuario = 'medico' | 'codificador';
export type Sexo = '' | 'M' | 'F' | 'I';
export type TipoObito = 'nao_fetal' | 'fetal';
export type IdadeUnidade = 'anos' | 'meses' | 'dias' | 'horas' | 'minutos';
export type LocalOcorrencia = '' | '1' | '2' | '3' | '4' | '5' | '6' | '9';
export type SimNaoIgnorado = '' | '1' | '2' | '9';
/** Official DO Campo 37 (Manual 2022, p. 40) */
export type Campo37Mif = '' | '1' | '2' | '3' | '4' | '5' | '8' | '9';
export type MorteRelacaoParto = '' | '1' | '2' | '3' | '9';
export type CircunstanciaObito = '' | '1' | '2' | '3' | '4' | '9';
export type TipoGravidez = '' | '1' | '2' | '3' | '9';
export type TipoParto = '' | '1' | '2' | '9';
export type FonteInfo = '' | '1' | '2' | '3' | '4' | '9';
/** Official DO Campo 51 — tipo de local de ocorrência do acidente/violência */
export type LocalAcidente = '' | '1' | '2' | '3' | '4' | '5' | '9';

export interface CidEntry {
  /** Formatted code (e.g., I21.9 or A97.2) */
  c: string;
  /** Official DATASUS / MS 2019 description in PT-BR */
  d: string;
  /** RESTRSEXO: 'F' | 'M' | '' */
  s: '' | 'F' | 'M';
  /** CAUSAOBITO: 'N' (low/no probability as underlying cause) | '' */
  o: '' | 'N';
  /** Present when excluded in CID-10 2019: suggested replacement, or '' if none */
  dep?: string;
}

export interface CidDataset {
  version: string;
  source: string;
  count: number;
  items: CidEntry[];
}

export interface CausalLine {
  cid: string;
  descricao: string;
  tempo: string;
}

export type PartILineKey = 'a' | 'b' | 'c' | 'd';

export interface DoFormState {
  perfilUsuario: PerfilUsuario;

  // Bloco I, II & III
  tipoObito: TipoObito;
  dataObito: string; // YYYY-MM-DD
  horaObito: string; // HH:MM
  sexo: Sexo;
  idadeValor: string;
  idadeUnidade: IdadeUnidade;
  localOcorrencia: LocalOcorrencia;
  ufOcorrencia: string;
  municipioOcorrencia: string;
  codMunOcorrencia: string;
  ufResidencia: string;
  municipioResidencia: string;
  codMunResidencia: string;

  // Bloco IV (Fetal / < 1 ano)
  gestacaoSemanas: string; // Campo 31
  tipoGravidez: TipoGravidez; // Campo 32
  tipoParto: TipoParto; // Campo 33
  morteRelacaoParto: MorteRelacaoParto; // Campo 34
  pesoGramas: string; // Campo 35
  numeroDnv: string; // Campo 36 (apenas não fetal)

  // Bloco V (Condições e causas do óbito)
  campo37Mif: Campo37Mif; // Campo 37 (MIF 10-49 anos)
  assistenciaMedica: SimNaoIgnorado; // Campo 38
  necropsia: SimNaoIgnorado; // Campo 39
  parteI: Record<PartILineKey, CausalLine>; // Campo 40 - Parte I
  parteII: CausalLine[]; // Campo 40 - Parte II

  // Bloco VII (Causas Externas)
  circunstanciaTipo: '' | 'natural' | 'nao_natural';
  circObito: CircunstanciaObito; // Campo 48
  acidenteTrabalho: SimNaoIgnorado; // Campo 49
  fonteInfo: FonteInfo; // Campo 50
  numeroOcorrenciaPolicial: string; // Campo 50 (quando fonteInfo === '1')
  localAcidente: LocalAcidente; // Campo 51
  descricaoSumaria: string; // Campo 51
}

export type IssueSeverity = 'error' | 'warning' | 'info';

export interface ValidationIssue {
  id: string;
  severity: IssueSeverity;
  field: string;
  title: string;
  message: string;
  suggestion?: string;
}

export interface AdaptiveBlocks {
  showFetalInfant: boolean;
  showMif: boolean;
  showExternalCauses: boolean;
}

export interface UnderlyingCauseInfo {
  line: PartILineKey | null;
  cid: string;
  descricao: string;
}

export interface ValidationSummary {
  score: number;
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
  infos: ValidationIssue[];
  underlyingCause: UnderlyingCauseInfo;
  adaptive: AdaptiveBlocks;
}

export interface SimExportRecord {
  META_ASSIST: {
    gerado_em: string;
    ferramenta: string;
    perfil: PerfilUsuario;
    aviso: string;
    score_qualidade: number;
  };
  TIPOBITO: string;
  DTOBITO: string;
  HORAOBITO: string;
  SEXO: string;
  IDADE: string;
  LOCOCOR: string;
  CODMUNOCOR: string;
  CODMUNRES: string;
  SEMAGESTAC: string;
  GRAVIDEZ: string;
  PARTO: string;
  OBITOPARTO: string;
  PESO: string;
  NUMERODN: string;
  TPMORTEOCO: string;
  ASSISTMED: string;
  NECROPSIA: string;
  LINHAA: string;
  LINHAB: string;
  LINHAC: string;
  LINHAD: string;
  LINHAII: string;
  CAUSABAS: string;
  CIRCOBITO: string;
  ACIDTRAB: string;
  FONTE: string;
  OCORRENCIA_POLICIAL?: string;
  LOCALACID: string;
  ESC_SUMARIO: string;
  INTERVALOS: { A: string; B: string; C: string; D: string; II: string[] };
}
