import { describe, expect, it } from 'vitest';
import type { CidEntry, DoFormState } from '../../types/sim';
import { buildCidIndex, searchCid10 } from '../cidSearch';
import { buildSimJson, formatSimDate, formatSimIdade } from '../simExport';
import { SEXO_OPTIONS } from '../options';
import { findIncompleteTerms, getAdaptiveBlocks, isPresumptiveMaternalCid, validateDoForm } from '../simRules';

const SAMPLE_CID: CidEntry[] = [
  { c: 'I21.9', d: 'Infarto agudo do miocárdio não especificado', s: '', o: '' },
  { c: 'I46.9', d: 'Parada cardíaca não especificada', s: '', o: 'N' },
  { c: 'I61.9', d: 'Hemorragia intracerebral não especificada', s: '', o: '' },
  { c: 'I64', d: 'Acidente vascular cerebral, não especificado como hemorrágico ou isquêmico', s: '', o: '' },
  { c: 'I26.9', d: 'Embolia pulmonar sem menção de cor pulmonale agudo', s: '', o: '' },
  { c: 'I80.2', d: 'Flebite e tromboflebite de outros vasos profundos dos membros inferiores', s: '', o: '' },
  { c: 'J44.1', d: 'Doença pulmonar obstrutiva crônica com exacerbação aguda não especificada', s: '', o: '' },
  { c: 'A90', d: 'Dengue [dengue clássico]', s: '', o: '', dep: 'A97.0–A97.9' },
  { c: 'A97.2', d: 'Dengue grave', s: '', o: '' },
  { c: 'A92.5', d: 'Doença pelo Zika vírus', s: '', o: '' },
  { c: 'A41.9', d: 'Sepse, septicemia não especificada', s: '', o: '' },
  { c: 'C61', d: 'Neoplasia maligna da próstata', s: 'M', o: '' },
  { c: 'O14.2', d: 'Síndrome HELLP', s: 'F', o: '' },
  { c: 'O99.0', d: 'Anemia complicando a gravidez, o parto e o puerpério', s: 'F', o: '' },
  { c: 'V89.2', d: 'Pessoa traumatizada em um acidente de trânsito não especificado', s: '', o: '' },
];

const CID_MAP = new Map(SAMPLE_CID.map((e) => [e.c, e]));

function makeEmptyForm(overrides: Partial<DoFormState> = {}): DoFormState {
  return {
    perfilUsuario: 'codificador',
    tipoObito: 'nao_fetal',
    dataObito: '2026-12-26',
    horaObito: '14:30',
    sexo: 'M',
    idadeValor: '68',
    idadeUnidade: 'anos',
    localOcorrencia: '1',
    ufOcorrencia: 'PA',
    municipioOcorrencia: 'Belém',
    codMunOcorrencia: '1501402',
    ufResidencia: 'PA',
    municipioResidencia: 'Belém',
    codMunResidencia: '1501402',
    gestacaoSemanas: '',
    tipoGravidez: '',
    tipoParto: '',
    morteRelacaoParto: '',
    pesoGramas: '',
    numeroDnv: '',
    campo37Mif: '',
    assistenciaMedica: '1',
    necropsia: '2',
    parteI: {
      a: { cid: 'I21.9', descricao: 'Infarto agudo do miocárdio não especificado', tempo: '2 horas' },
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
    ...overrides,
  };
}

describe('cidSearch', () => {
  const index = buildCidIndex(SAMPLE_CID);

  it('finds exact code with and without dot', () => {
    expect(searchCid10(index, 'I21.9')[0]?.c).toBe('I21.9');
    expect(searchCid10(index, 'i219')[0]?.c).toBe('I21.9');
  });

  it('expands MS/SVSA 2024 Apêndice C acronyms and 2019 updates', () => {
    expect(searchCid10(index, 'IAM')[0]?.c).toBe('I21.9');
    expect(searchCid10(index, 'AVCH')[0]?.c).toBe('I61.9');
    expect(searchCid10(index, 'TVP')[0]?.c).toBe('I80.2');
    expect(searchCid10(index, 'DHEG')[0]?.c).toBe('O14.2');
    expect(searchCid10(index, 'dengue')[0]?.c).toBe('A97.2');
    expect(searchCid10(index, 'zika')[0]?.c).toBe('A92.5');
  });

  it('handles accent-insensitive queries', () => {
    expect(searchCid10(index, 'neoplasia prostata')[0]?.c).toBe('C61');
  });
});

describe('getAdaptiveBlocks', () => {
  it('activates MIF block for women aged 10-49', () => {
    const blocks = getAdaptiveBlocks(makeEmptyForm({ sexo: 'F', idadeValor: '29', idadeUnidade: 'anos' }));
    expect(blocks.showMif).toBe(true);
    expect(blocks.showFetalInfant).toBe(false);
  });

  it('activates fetal/infant block for fetal deaths and age < 1 year', () => {
    expect(getAdaptiveBlocks(makeEmptyForm({ tipoObito: 'fetal' })).showFetalInfant).toBe(true);
    expect(getAdaptiveBlocks(makeEmptyForm({ idadeValor: '8', idadeUnidade: 'meses' })).showFetalInfant).toBe(true);
  });

  it('activates external causes block when CID starts with V-Y/S-T', () => {
    const form = makeEmptyForm({
      parteI: {
        a: { cid: 'V89.2', descricao: 'Acidente de trânsito', tempo: '1 hora' },
        b: { cid: '', descricao: '', tempo: '' },
        c: { cid: '', descricao: '', tempo: '' },
        d: { cid: '', descricao: '', tempo: '' },
      },
    });
    expect(getAdaptiveBlocks(form).showExternalCauses).toBe(true);
  });
});

describe('validateDoForm', () => {
  it('scores a clean consistent form at 100', () => {
    const result = validateDoForm(makeEmptyForm(), CID_MAP);
    expect(result.score).toBe(100);
    expect(result.errors).toHaveLength(0);
    expect(result.warnings).toHaveLength(0);
    expect(result.underlyingCause.cid).toBe('I21.9');
  });

  it('flags RESTRSEXO mismatch as error', () => {
    const form = makeEmptyForm({
      sexo: 'F',
      idadeValor: '60',
      parteI: {
        a: { cid: 'C61', descricao: 'Neoplasia maligna da próstata', tempo: '1 ano' },
        b: { cid: '', descricao: '', tempo: '' },
        c: { cid: '', descricao: '', tempo: '' },
        d: { cid: '', descricao: '', tempo: '' },
      },
    });
    const result = validateDoForm(form, CID_MAP);
    expect(result.errors.some((e) => e.id.startsWith('sex-mismatch'))).toBe(true);
  });

  it('warns on CAUSAOBITO=N and garbage codes (I46.9)', () => {
    const form = makeEmptyForm({
      parteI: {
        a: { cid: 'I46.9', descricao: 'Parada cardíaca não especificada', tempo: '' },
        b: { cid: '', descricao: '', tempo: '' },
        c: { cid: '', descricao: '', tempo: '' },
        d: { cid: '', descricao: '', tempo: '' },
      },
    });
    const result = validateDoForm(form, CID_MAP);
    expect(result.warnings.some((w) => w.id.startsWith('causaobito-n'))).toBe(true);
    expect(result.warnings.some((w) => w.id.startsWith('garbage-I46.9'))).toBe(true);
  });

  it('warns on deprecated 2019 codes (A90 -> A97.0–A97.9)', () => {
    const form = makeEmptyForm({
      parteI: {
        a: { cid: 'A90', descricao: 'Dengue [dengue clássico]', tempo: '5 dias' },
        b: { cid: '', descricao: '', tempo: '' },
        c: { cid: '', descricao: '', tempo: '' },
        d: { cid: '', descricao: '', tempo: '' },
      },
    });
    const result = validateDoForm(form, CID_MAP);
    expect(result.warnings.some((w) => w.id === 'deprecated-2019-A90')).toBe(true);
  });

  it('flags incomplete Apêndice A terms and prohibits "natimorto"', () => {
    expect(findIncompleteTerms('AVC').some((h) => h.id === 'avc')).toBe(true);
    expect(findIncompleteTerms('AVC hemorrágico').some((h) => h.id === 'avc')).toBe(false);

    const form = makeEmptyForm({
      tipoObito: 'fetal',
      gestacaoSemanas: '18',
      pesoGramas: '420',
      numeroDnv: '123456',
      parteI: {
        a: { cid: '', descricao: 'Natimorto', tempo: '' },
        b: { cid: '', descricao: '', tempo: '' },
        c: { cid: '', descricao: '', tempo: '' },
        d: { cid: '', descricao: '', tempo: '' },
      },
    });
    const result = validateDoForm(form, CID_MAP);
    expect(result.errors.some((e) => e.id.startsWith('natimorto-'))).toBe(true);
    expect(result.errors.some((e) => e.id === 'fetal-with-dnv')).toBe(true);
    expect(result.infos.some((i) => i.id === 'cfm-fetal-threshold')).toBe(true);
  });

  it('requires Campo 37 and alerts on Anexo 1 presumptive maternal death CIDs', () => {
    expect(isPresumptiveMaternalCid('I26.9')).toBe(true);
    expect(isPresumptiveMaternalCid('A41.9')).toBe(true);

    const formMissing = makeEmptyForm({ sexo: 'F', idadeValor: '32', campo37Mif: '' });
    expect(validateDoForm(formMissing, CID_MAP).errors.some((e) => e.id === 'missing-mif')).toBe(true);

    const formPresumptive = makeEmptyForm({
      sexo: 'F',
      idadeValor: '28',
      campo37Mif: '8',
      parteI: {
        a: { cid: 'I26.9', descricao: 'Embolia pulmonar', tempo: '1 hora' },
        b: { cid: '', descricao: '', tempo: '' },
        c: { cid: '', descricao: '', tempo: '' },
        d: { cid: '', descricao: '', tempo: '' },
      },
    });
    expect(
      validateDoForm(formPresumptive, CID_MAP).warnings.some((w) => w.id === 'presumptive-maternal-I26.9'),
    ).toBe(true);
  });
});

describe('simExport', () => {
  it('encodes SIM date and age formats correctly', () => {
    expect(formatSimDate('2026-12-26')).toBe('26122026');
    expect(formatSimIdade('45', 'anos')).toBe('445');
    expect(formatSimIdade('105', 'anos')).toBe('505');
    expect(formatSimIdade('6', 'meses')).toBe('306');
    expect(formatSimIdade('12', 'dias')).toBe('212');
    expect(formatSimIdade('3', 'horas')).toBe('103');
  });

  it('exports official SIM fields and clears DNV for fetal deaths', () => {
    const rec = buildSimJson(
      makeEmptyForm({ tipoObito: 'fetal', numeroDnv: '999', assistenciaMedica: '1', necropsia: '2' }),
      92,
    );
    expect(rec.TIPOBITO).toBe('1');
    expect(rec.NUMERODN).toBe('');
    expect(rec.ASSISTMED).toBe('1');
    expect(rec.NECROPSIA).toBe('2');
    expect(rec.CAUSABAS).toBe('I219');

    const mif = buildSimJson(makeEmptyForm({ sexo: 'F', idadeValor: '30', campo37Mif: '8' }), 100);
    expect(mif.TPMORTEOCO).toBe('8');
  });

  it('uses M/F/I labels in UI while exporting 1/2/0 to SIM JSON', () => {
    expect(SEXO_OPTIONS.M).toMatch(/^M /);
    expect(SEXO_OPTIONS.F).toMatch(/^F /);
    expect(SEXO_OPTIONS.I).toMatch(/^I /);
    expect(buildSimJson(makeEmptyForm({ sexo: 'M' }), 100).SEXO).toBe('1');
    expect(buildSimJson(makeEmptyForm({ sexo: 'F' }), 100).SEXO).toBe('2');
    expect(buildSimJson(makeEmptyForm({ sexo: 'I' }), 100).SEXO).toBe('0');
  });

  it('accepts gestacaoSemanas=99 (Ignorado) without triggering missing or CFM <20w alerts', () => {
    const res = validateDoForm(
      makeEmptyForm({ tipoObito: 'fetal', gestacaoSemanas: '99', pesoGramas: '1200' }),
      CID_MAP,
    );
    expect(res.warnings.some((w) => w.id === 'missing-bloco-iv')).toBe(false);
    expect(res.infos.some((i) => i.id === 'cfm-fetal-threshold')).toBe(false);
  });

  it('exports OCORRENCIA_POLICIAL only for external causes with fonteInfo=1', () => {
    const hidden = buildSimJson(
      makeEmptyForm({ circunstanciaTipo: 'natural', fonteInfo: '1', numeroOcorrenciaPolicial: 'BO-123' }),
      100,
    );
    expect(hidden.OCORRENCIA_POLICIAL).toBeUndefined();

    const otherSource = buildSimJson(
      makeEmptyForm({ circunstanciaTipo: 'nao_natural', fonteInfo: '2', numeroOcorrenciaPolicial: 'BO-123' }),
      100,
    );
    expect(otherSource.OCORRENCIA_POLICIAL).toBeUndefined();

    const shown = buildSimJson(
      makeEmptyForm({ circunstanciaTipo: 'nao_natural', fonteInfo: '1', numeroOcorrenciaPolicial: ' BO-123 ' }),
      100,
    );
    expect(shown.OCORRENCIA_POLICIAL).toBe('BO-123');
  });
});
