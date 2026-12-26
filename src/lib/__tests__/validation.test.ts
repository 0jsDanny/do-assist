import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { CausalLine, CidDataset, DoFormState } from '../../types/sim';
import { parseDurationDays } from '../duration';
import { createExampleForm } from '../forms';
import { buildSimJson } from '../simExport';
import { isIllDefinedCid, validateDoForm } from '../simRules';

const dataset = JSON.parse(
  readFileSync(new URL('../../../public/data/cid10.json', import.meta.url), 'utf8'),
) as CidDataset;
const cidMap = new Map(dataset.items.map((e) => [e.c, e]));

const line = (cid = '', tempo = ''): CausalLine => ({ cid, descricao: cidMap.get(cid)?.d ?? '', tempo });
const chain = (a: CausalLine, b = line(), c = line(), d = line()) => ({ a, b, c, d });

const validate = (overrides: Partial<DoFormState> = {}) =>
  validateDoForm({ ...createExampleForm('codificador'), ...overrides }, cidMap);
const ids = (overrides: Partial<DoFormState>) => {
  const { errors, warnings } = validate(overrides);
  return [...errors, ...warnings].map((issue) => issue.id);
};

describe('exemplo', () => {
  it('é uma ficha sem erros nem alertas', () => {
    const summary = validate();
    expect([...summary.errors, ...summary.warnings]).toEqual([]);
    expect(summary.score).toBe(100);
    expect(summary.underlyingCause.cid).toBe('K25.4');
  });

  it('usa as descrições da tabela oficial', () => {
    const { parteI, parteII } = createExampleForm('medico');
    for (const entry of [parteI.a, parteI.b, parteI.c, ...parteII]) {
      expect(cidMap.get(entry.cid)?.d).toBe(entry.descricao);
    }
  });
});

describe('causa básica mal definida', () => {
  it.each(['R54', 'R53', 'R68.8', 'I99', 'I95.9', 'J96.0', 'P28.5'])('%s gera alerta', (code) => {
    expect(ids({ parteI: chain(line(code)) })).toContain(`garbage-${code}`);
  });

  it('I64 pede o tipo do AVC', () => {
    expect(ids({ parteI: chain(line('I64')) })).toContain('garbage-I64');
  });

  it('não inclui R95 nem causas específicas', () => {
    expect(['R95', 'R95.9', 'J18.9', 'K25.4'].filter(isIllDefinedCid)).toEqual([]);
  });

  it('só olha a causa básica, não as linhas acima dela', () => {
    expect(ids({ parteI: chain(line('R54'), line('K25.4')) })).not.toContain('garbage-R54');
  });
});

describe('lesão e causa externa', () => {
  const external = { circunstanciaTipo: 'nao_natural' as const, parteII: [] };

  it.each(['S06.9', 'S72.0', 'T14.9', 'T81.4'])('%s como causa básica é erro', (code) => {
    const { errors, warnings, score } = validate({ ...external, parteI: chain(line(code)) });
    expect(errors.map((e) => e.id)).toContain(`injury-underlying-${code}`);
    expect(warnings.map((w) => w.id)).not.toContain(`causaobito-n-${code}`);
    expect(score).toBeLessThan(100);
  });

  it('aceita a lesão acima da causa externa', () => {
    const parteI = chain(line('S06.9'), line('V29.9'));
    expect(ids({ ...external, parteI }).filter((id) => id.startsWith('injury'))).toEqual([]);
    expect(validate({ ...external, parteI }).underlyingCause.cid).toBe('V29.9');
  });

  it('com as quatro linhas ocupadas, não manda usar a linha de baixo', () => {
    const parteI = chain(line('T79.4'), line('S36.1'), line('S27.3'), line('S22.4'));
    const issue = validate({ ...external, parteI }).errors.find((e) => e.id === 'injury-underlying-S22.4');
    expect(issue?.suggestion).toContain('quatro linhas');
  });
});

describe('idade e data', () => {
  it('avisa quando a idade falta, citando o Campo 37 para mulheres', () => {
    const { warnings } = validate({ sexo: 'F', idadeValor: '' });
    expect(warnings.find((w) => w.id === 'missing-age')?.message).toContain('Campo 37');
  });

  it('não pede nem exporta idade no óbito fetal', () => {
    const fetal = { tipoObito: 'fetal' as const, idadeValor: '30', sexo: 'F' as const };
    expect(ids({ ...fetal, idadeValor: '' })).not.toContain('missing-age');
    expect(validate(fetal).adaptive.showMif).toBe(false);
    expect(buildSimJson({ ...createExampleForm('medico'), ...fetal }, 100).IDADE).toBe('');
  });

  it.each([
    ['30', 'dias'],
    ['0', 'anos'],
    ['0', 'meses'],
    ['300', 'anos'],
  ] as const)('recusa %s %s', (idadeValor, idadeUnidade) => {
    expect(ids({ idadeValor, idadeUnidade })).toContain('age-out-of-range');
  });

  it('aceita os limites do manual', () => {
    expect(ids({ idadeValor: '29', idadeUnidade: 'dias', gestacaoSemanas: '39', pesoGramas: '3000' })).toEqual([]);
  });

  it('recusa óbito no futuro e aceita o de hoje', () => {
    const form = createExampleForm('medico');
    const run = (dataObito: string) =>
      validateDoForm({ ...form, dataObito }, cidMap, '2026-12-26').errors.map((e) => e.id);
    expect(run('2031-01-01')).toContain('future-date');
    expect(run('2026-12-26')).not.toContain('future-date');
  });
});

describe('tempos da cadeia causal', () => {
  it.each([
    ['minutos', null],
    ['6 horas', 0.25],
    ['1 semana', 7],
    ['2 a 3 dias', 3],
    ['cerca de 1,5 h', 0.0625],
    ['1 ano e 6 meses', 365.25 * 1.5],
  ])('lê "%s"', (text, days) => {
    expect(parseDurationDays(text)).toBe(days);
  });

  it('alerta quando a causa é mais recente que a consequência', () => {
    expect(ids({ parteI: chain(line('I21.9', '10 anos'), line('I25.1', '1 hora')) })).toContain('time-order-b');
  });

  it('reproduz o exemplo 1 do livro-texto (12, 3 e 10 dias)', () => {
    const parteI = chain(line('A41.9', '12 dias'), line('J18.0', '3 dias'), line('I61.9', '10 dias'));
    expect(ids({ parteI }).filter((id) => id.startsWith('time-order'))).toEqual(['time-order-b']);
  });

  it('compara por cima de linhas sem tempo e aceita tempos iguais', () => {
    const skipped = chain(line('R57.1', '2 dias'), line('K92.2'), line('K25.4', '1 dia'));
    expect(ids({ parteI: skipped })).toContain('time-order-c');
    const equal = chain(line('R57.1', '12 meses'), line('K25.4', '1 ano'));
    expect(ids({ parteI: equal })).not.toContain('time-order-b');
  });
});

describe('lista CID-10 2019', () => {
  it('todo código sugerido como substituto existe na tabela', () => {
    for (const { c, dep } of dataset.items) {
      // Hints are a code, a category (U82) or a range (N18.1–N18.4).
      for (const hint of dep?.split('–').filter(Boolean) ?? []) {
        const found = cidMap.has(hint) || dataset.items.some((e) => e.c.startsWith(`${hint}.`));
        expect(found, `${c} sugere ${hint}`).toBe(true);
      }
    }
  });

  it('marca os excluídos, com ou sem substituto', () => {
    expect(cidMap.get('N18.0')?.dep).toBe('N18.5');
    expect(cidMap.get('I84.9')?.dep).toBe('');
    expect(ids({ parteI: chain(line('I84.9')) })).toContain('deprecated-2019-I84.9');
  });
});
