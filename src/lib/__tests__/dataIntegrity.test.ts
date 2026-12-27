import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { CausalLine, CidDataset, DoFormState } from '../../types/sim';
import { fromChronological, toChronological } from '../causalChain';
import { buildCidIndex, searchCid10 } from '../cidSearch';
import { buildSimJson, formatSimIdade, toLocalIsoDate } from '../simExport';
import { validateDoForm } from '../simRules';

const line = (cid = '', descricao = '', tempo = ''): CausalLine => ({ cid, descricao, tempo });

const form = (overrides: Partial<DoFormState> = {}): DoFormState => ({
  perfilUsuario: 'codificador',
  tipoObito: 'nao_fetal',
  dataObito: '2026-12-26',
  horaObito: '',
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
  assistenciaMedica: '',
  necropsia: '',
  parteI: { a: line('I21.9', 'IAM', '2 horas'), b: line(), c: line(), d: line() },
  parteII: [],
  circunstanciaTipo: 'natural',
  circObito: '',
  acidenteTrabalho: '',
  fonteInfo: '',
  numeroOcorrenciaPolicial: '',
  localAcidente: '',
  descricaoSumaria: '',
  ...overrides,
});

describe('busca na tabela CID-10 completa', () => {
  const dataset = JSON.parse(
    readFileSync(new URL('../../../public/data/cid10.json', import.meta.url), 'utf8'),
  ) as CidDataset;
  const index = buildCidIndex(dataset.items);
  const first = (query: string) => searchCid10(index, query)[0]?.c;

  it.each([
    ['infarto cerebral', 'I63.9'],
    ['avc isquemico', 'I63.9'],
    ['ave hemorrágico', 'I61.9'],
    ['ca de pulmao', 'C34.9'],
    ['cancer de mama', 'C50.9'],
    ['ca de prostata', 'C61'],
    ['derrame pleural', 'J90'],
    ['infarto', 'I21.9'],
    ['iam anterior', 'I21.0'],
    ['pneumonia', 'J18.9'],
    ['insuficiencia renal aguda', 'N17.9'],
    ['parada respiratoria', 'R09.2'],
    ['i219', 'I21.9'],
  ])('"%s" traz %s primeiro', (query, code) => {
    expect(first(query)).toBe(code);
  });

  it('não mistura outros sítios quando a sigla vem com um qualificador', () => {
    const codes = searchCid10(index, 'ca de pulmao', { limit: 5 }).map((e) => e.c);
    expect(codes.every((c) => c.startsWith('C34') || c === 'C78.0')).toBe(true);
  });
});

describe('exportação SIM', () => {
  it('omite o que ficou em blocos ocultos', () => {
    const record = buildSimJson(
      form({
        campo37Mif: '1',
        pesoGramas: '900',
        gestacaoSemanas: '30',
        tipoParto: '1',
        numeroDnv: '123',
        circObito: '3',
        fonteInfo: '1',
        descricaoSumaria: 'colisão',
      }),
      100,
    );
    expect(record).toMatchObject({
      TPMORTEOCO: '',
      PESO: '',
      SEMAGESTAC: '',
      PARTO: '',
      NUMERODN: '',
      CIRCOBITO: '',
      FONTE: '',
      ESC_SUMARIO: '',
    });
  });

  it('exporta os intervalos alinhados com as linhas', () => {
    const record = buildSimJson(
      form({ parteII: [line('', '', '1 ano'), line('E11.9', 'DM2', '10 anos')] }),
      100,
    );
    expect(record.LINHAII).toBe('*E119');
    expect(record.INTERVALOS).toEqual({ A: '2 horas', B: '', C: '', D: '', II: ['10 anos'] });
  });

  it.each([
    ['150', 'dias'],
    ['36', 'horas'],
    ['18', 'meses'],
    ['90', 'minutos'],
    ['230', 'anos'],
  ] as const)('não trunca %s %s: deixa em branco e acusa erro', (idadeValor, idadeUnidade) => {
    expect(formatSimIdade(idadeValor, idadeUnidade)).toBe('');
    const { errors } = validateDoForm(form({ idadeValor, idadeUnidade }), new Map());
    expect(errors.map((e) => e.id)).toContain('age-out-of-range');
  });

  it('usa o dia local, não o dia UTC', () => {
    expect(toLocalIsoDate(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05');
  });
});

describe('cadeia causal do Modo Guiado', () => {
  const pneumonia = line('J18.9', 'Pneumonia');
  const dpoc = line('J44.9', 'DPOC');

  it('põe o evento final na linha (a) mesmo em cadeia curta', () => {
    expect(fromChronological([dpoc, pneumonia])).toEqual({ a: pneumonia, b: dpoc, c: line(), d: line() });
  });

  it('fecha lacunas preservando a ordem', () => {
    const chain = toChronological({ a: line(), b: pneumonia, c: line(), d: dpoc });
    expect(chain).toEqual([dpoc, pneumonia]);
  });
});
