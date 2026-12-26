import type { CausalLine, DoFormState, SimExportRecord } from '../types/sim';
import { computeUnderlyingCause } from './simRules';

export function formatSimDate(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return '';
  return `${match[3]}${match[2]}${match[1]}`;
}

export function formatSimTime(time: string): string {
  return time.replace(':', '').trim();
}

export function formatSimSexo(sexo: DoFormState['sexo']): string {
  if (sexo === 'M') return '1';
  if (sexo === 'F') return '2';
  if (sexo === 'I') return '0';
  return '';
}

/**
 * Encodes age using the official 3-digit DATASUS SIM convention:
 * - 0XX: minutes (<= 59)
 * - 1XX: hours
 * - 2XX: days
 * - 3XX: months
 * - 4XX: years (00-99)
 * - 5XX: years >= 100
 */
export function formatSimIdade(valor: string, unidade: DoFormState['idadeUnidade']): string {
  const trimmed = valor.trim();
  if (!trimmed) return '';
  const n = Math.floor(Number(trimmed));
  if (!Number.isFinite(n) || n < 0) return '';

  const pad2 = (v: number) => String(Math.min(99, Math.max(0, v))).padStart(2, '0');
  switch (unidade) {
    case 'minutos':
      return `0${pad2(n)}`;
    case 'horas':
      return `1${pad2(n)}`;
    case 'dias':
      return `2${pad2(n)}`;
    case 'meses':
      return `3${pad2(n)}`;
    case 'anos':
      if (n >= 100) return `5${pad2(n - 100)}`;
      return `4${pad2(n)}`;
  }
}

function formatLineForSim(line: CausalLine): string {
  const code = line.cid.trim().toUpperCase().replace(/\./g, '');
  if (code) return `*${code}`;
  return line.descricao.trim();
}

export function buildSimJson(form: DoFormState, score: number): SimExportRecord {
  const underlying = computeUnderlyingCause(form);
  return {
    META_ASSIST: {
      gerado_em: new Date().toISOString(),
      ferramenta: 'DO-Assist (https://0jsdanny.github.io/do-assist/)',
      perfil: form.perfilUsuario,
      aviso: 'Rascunho de apoio gerado localmente no navegador. Nao substitui a Declaracao de Obito oficial.',
      score_qualidade: score,
    },
    TIPOBITO: form.tipoObito === 'fetal' ? '1' : '2',
    DTOBITO: formatSimDate(form.dataObito),
    HORAOBITO: formatSimTime(form.horaObito),
    SEXO: formatSimSexo(form.sexo),
    IDADE: formatSimIdade(form.idadeValor, form.idadeUnidade),
    LOCOCOR: form.localOcorrencia,
    CODMUNOCOR: form.codMunOcorrencia.trim(),
    CODMUNRES: form.codMunResidencia.trim(),
    SEMAGESTAC: form.gestacaoSemanas.trim(),
    GRAVIDEZ: form.tipoGravidez,
    PARTO: form.tipoParto,
    OBITOPARTO: form.morteRelacaoParto,
    PESO: form.pesoGramas.trim(),
    NUMERODN: form.tipoObito === 'fetal' ? '' : form.numeroDnv.trim(),
    TPMORTEOCO: form.campo37Mif,
    ASSISTMED: form.assistenciaMedica,
    NECROPSIA: form.necropsia,
    LINHAA: formatLineForSim(form.parteI.a),
    LINHAB: formatLineForSim(form.parteI.b),
    LINHAC: formatLineForSim(form.parteI.c),
    LINHAD: formatLineForSim(form.parteI.d),
    LINHAII: form.parteII.map(formatLineForSim).filter(Boolean).join(' '),
    CAUSABAS: underlying.cid.replace(/\./g, ''),
    CIRCOBITO: form.circObito,
    ACIDTRAB: form.acidenteTrabalho,
    FONTE: form.fonteInfo,
    LOCALACID: form.localAcidente,
    ESC_SUMARIO: form.descricaoSumaria.trim(),
  };
}

export function downloadSimJson(form: DoFormState, score: number): void {
  const record = buildSimJson(form, score);
  const blob = new Blob([JSON.stringify(record, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const datePart = form.dataObito || 'rascunho';
  link.href = url;
  link.download = `do-assist-sim-${datePart}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
