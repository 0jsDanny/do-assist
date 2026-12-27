import type { DoFormState, PerfilUsuario } from '../types/sim';
import { toLocalIsoDate } from './date';

export function createInitialForm(): DoFormState {
  return {
    perfilUsuario: 'medico',
    tipoObito: 'nao_fetal',
    dataObito: toLocalIsoDate(),
    horaObito: '',
    sexo: '',
    idadeValor: '',
    idadeUnidade: 'anos',
    localOcorrencia: '1',
    ufOcorrencia: 'PA',
    municipioOcorrencia: '',
    codMunOcorrencia: '',
    ufResidencia: 'PA',
    municipioResidencia: '',
    codMunResidencia: '',
    gestacaoSemanas: '',
    tipoGravidez: '',
    tipoParto: '',
    morteRelacaoParto: '',
    pesoGramas: '',
    numeroDnv: '',
    campo37Mif: '',
    assistenciaMedica: '',
    necropsia: '',
    parteI: {
      a: { cid: '', descricao: '', tempo: '' },
      b: { cid: '', descricao: '', tempo: '' },
      c: { cid: '', descricao: '', tempo: '' },
      d: { cid: '', descricao: '', tempo: '' },
    },
    parteII: [],
    circunstanciaTipo: 'natural',
    circObito: '',
    acidenteTrabalho: '',
    fonteInfo: '',
    numeroOcorrenciaPolicial: '',
    localAcidente: '',
    descricaoSumaria: '',
  };
}

/** A fictitious, well-filled form: a specific underlying cause and times that grow downwards. */
export function createExampleForm(perfil: PerfilUsuario): DoFormState {
  return {
    ...createInitialForm(),
    perfilUsuario: perfil,
    horaObito: '08:15',
    sexo: 'M',
    idadeValor: '72',
    municipioOcorrencia: 'Belém',
    codMunOcorrencia: '1501402',
    municipioResidencia: 'Belém',
    codMunResidencia: '1501402',
    assistenciaMedica: '1',
    necropsia: '2',
    parteI: {
      a: { cid: 'R57.1', descricao: 'Choque hipovolêmico', tempo: '2 horas' },
      b: { cid: 'K92.2', descricao: 'Hemorragia gastrointestinal, sem outra especificação', tempo: '6 horas' },
      c: {
        cid: 'K25.4',
        descricao: 'Úlcera gástrica - crônica ou não especificada com hemorragia',
        tempo: '2 dias',
      },
      d: { cid: '', descricao: '', tempo: '' },
    },
    parteII: [{ cid: 'I10', descricao: 'Hipertensão essencial (primária)', tempo: '10 anos' }],
  };
}

/** True while nothing would be lost by replacing the form: it is blank or the untouched example. */
export function isDisposable(form: DoFormState): boolean {
  const same = (other: DoFormState) =>
    JSON.stringify({ ...form, perfilUsuario: other.perfilUsuario }) === JSON.stringify(other);
  return same(createInitialForm()) || same(createExampleForm(form.perfilUsuario));
}
