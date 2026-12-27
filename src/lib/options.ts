/** Code → label for every coded field, shared by the form and the printed mirror. */
import type { DoFormState } from '../types/sim';
import { BRAZIL_UFS } from './ibge';

type Options<K extends keyof DoFormState> = Record<Exclude<DoFormState[K] & string, ''>, string>;

export const UF_OPTIONS: Record<string, string> = Object.fromEntries(BRAZIL_UFS.map((uf) => [uf, uf]));

export const TIPO_OBITO_OPTIONS: Options<'tipoObito'> = {
  nao_fetal: '2 — Não fetal',
  fetal: '1 — Fetal',
};

export const SEXO_OPTIONS: Options<'sexo'> = {
  M: 'M — Masculino',
  F: 'F — Feminino',
  I: 'I — Ignorado',
};

export const IDADE_UNIDADE_OPTIONS: Options<'idadeUnidade'> = {
  anos: 'Anos',
  meses: 'Meses',
  dias: 'Dias',
  horas: 'Horas',
  minutos: 'Minutos',
};

export const LOCAL_OCORRENCIA_OPTIONS: Options<'localOcorrencia'> = {
  '1': '1 — Hospital',
  '2': '2 — Outro estabelecimento de saúde',
  '3': '3 — Domicílio',
  '4': '4 — Via pública',
  '5': '5 — Outros',
  '6': '6 — Aldeia indígena',
  '9': '9 — Ignorado',
};

export const TIPO_GRAVIDEZ_OPTIONS: Options<'tipoGravidez'> = {
  '1': '1 — Única',
  '2': '2 — Dupla',
  '3': '3 — Tripla ou mais',
  '9': '9 — Ignorado',
};

export const TIPO_PARTO_OPTIONS: Options<'tipoParto'> = {
  '1': '1 — Vaginal',
  '2': '2 — Cesáreo',
  '9': '9 — Ignorado',
};

export const MORTE_PARTO_OPTIONS: Options<'morteRelacaoParto'> = {
  '1': '1 — Antes',
  '2': '2 — Durante',
  '3': '3 — Depois',
  '9': '9 — Ignorado',
};

export const CAMPO37_OPTIONS: Options<'campo37Mif'> = {
  '1': '1 — Na gravidez',
  '2': '2 — No parto',
  '3': '3 — No abortamento',
  '4': '4 — Até 42 dias após o término da gestação',
  '5': '5 — De 43 dias a 1 ano após o término da gestação',
  '8': '8 — Não ocorreu nesses períodos',
  '9': '9 — Ignorado',
};

export const SIM_NAO_OPTIONS: Options<'assistenciaMedica'> = {
  '1': '1 — Sim',
  '2': '2 — Não',
  '9': '9 — Ignorado',
};

export const CIRCUNSTANCIA_OPTIONS: Options<'circObito'> = {
  '1': '1 — Acidente',
  '2': '2 — Suicídio',
  '3': '3 — Homicídio',
  '4': '4 — Outros',
  '9': '9 — Ignorado',
};

export const FONTE_OPTIONS: Options<'fonteInfo'> = {
  '1': '1 — Ocorrência policial',
  '2': '2 — Hospital',
  '3': '3 — Família',
  '4': '4 — Outra',
  '9': '9 — Ignorado',
};

export const LOCAL_ACIDENTE_OPTIONS: Options<'localAcidente'> = {
  '1': '1 — Via pública',
  '2': '2 — Endereço de residência',
  '3': '3 — Outro domicílio',
  '4': '4 — Estabelecimento comercial',
  '5': '5 — Outros',
  '9': '9 — Ignorado',
};
